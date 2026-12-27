import type { SupabaseClient } from '@supabase/supabase-js'
import type { SharedCartItem } from '@/app/api/carts/route'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_LINES = 500
const MAX_LINE_QTY = 999
/** Los ids viajan en la URL de PostgREST: se consultan por tandas para no exceder su largo. */
const ID_CHUNK = 100

type ResolveResult =
  | { ok: true; items: SharedCartItem[] }
  | { ok: false; error: string; status: 400 | 409 }

type RetailProduct = { id: string; name: string; price: number | string }
type Variant = { id: string; product_id: string; size_label: string; active: boolean | null }
type WholesaleProduct = {
  id: string
  name: string
  sell_price: number | string
  category_name: string | null
}

async function selectByIds<T>(
  ids: string[],
  query: (chunk: string[]) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const out: T[] = []
  for (let i = 0; i < ids.length; i += ID_CHUNK) {
    const { data, error } = await query(ids.slice(i, i + ID_CHUNK))
    if (error) throw error
    out.push(...((data ?? []) as T[]))
  }
  return out
}

function unavailable(item: SharedCartItem): ResolveResult {
  return {
    ok: false,
    status: 409,
    error: `«${item.name.slice(0, 120)}» ya no está disponible. Quitalo del carrito para continuar.`,
  }
}

/**
 * Nombre, precio y talle salen siempre de la base: lo que manda el navegador
 * solo identifica el producto y la cantidad.
 */
export async function resolveCartItems(
  supabase: SupabaseClient,
  items: SharedCartItem[],
  channel: 'retail' | 'wholesale',
): Promise<ResolveResult> {
  if (items.length > MAX_LINES) {
    return { ok: false, status: 400, error: 'El carrito tiene demasiados productos.' }
  }
  for (const it of items) {
    if (!UUID_RE.test(it.product_id) || (it.variant_id && !UUID_RE.test(it.variant_id))) {
      return { ok: false, status: 400, error: 'item inválido' }
    }
    if (!Number.isFinite(it.quantity) || it.quantity > MAX_LINE_QTY) {
      return { ok: false, status: 400, error: 'cantidad inválida' }
    }
  }

  const productIds = [...new Set(items.map((it) => it.product_id.toLowerCase()))]
  const out: SharedCartItem[] = []

  if (channel === 'wholesale') {
    const products = await selectByIds<WholesaleProduct>(productIds, (ids) =>
      supabase
        .from('wholesale_products')
        .select('id, name, sell_price, category_name')
        .eq('active', true)
        .in('id', ids),
    )
    const byId = new Map(products.map((p) => [p.id, p]))
    for (const it of items) {
      const p = byId.get(it.product_id.toLowerCase())
      if (!p) return unavailable(it)
      out.push({
        product_id: p.id,
        name: p.name,
        unit_price: Number(p.sell_price),
        quantity: it.quantity,
        category_name: p.category_name || 'Otros',
        category_sort_order: 0,
      })
    }
    return { ok: true, items: out }
  }

  const [products, variants] = await Promise.all([
    selectByIds<RetailProduct>(productIds, (ids) =>
      supabase.from('products').select('id, name, price').eq('active', true).in('id', ids),
    ),
    selectByIds<Variant>(productIds, (ids) =>
      supabase
        .from('product_variants')
        .select('id, product_id, size_label, active')
        .in('product_id', ids),
    ),
  ])
  const byId = new Map(products.map((p) => [p.id, p]))
  const variantById = new Map(variants.map((v) => [v.id, v]))
  const withVariants = new Set(variants.map((v) => v.product_id))

  for (const it of items) {
    const p = byId.get(it.product_id.toLowerCase())
    if (!p) return unavailable(it)

    const v = it.variant_id ? variantById.get(it.variant_id.toLowerCase()) : undefined
    if (it.variant_id || withVariants.has(p.id)) {
      if (!v || v.product_id !== p.id || v.active === false) return unavailable(it)
    }

    const line: SharedCartItem = {
      product_id: p.id,
      name: v ? `${p.name} — talle ${v.size_label}` : p.name,
      unit_price: Number(p.price),
      quantity: it.quantity,
    }
    if (v) {
      line.variant_id = v.id
      line.variant_label = v.size_label
    }
    if (it.category_id) line.category_id = it.category_id
    if (it.category_name) line.category_name = it.category_name.slice(0, 120)
    if (it.category_sort_order != null) line.category_sort_order = it.category_sort_order
    out.push(line)
  }
  return { ok: true, items: out }
}
