import type { SupabaseClient } from '@supabase/supabase-js'
import type { PublicWholesaleProduct, WholesaleProductRow } from '@/types/wholesale'
import type { WholesaleSort } from '@/lib/wholesale-tags'
import { WHOLESALE_COLOR_FILTERS, WHOLESALE_MATERIAL_FILTERS } from '@/lib/wholesale-tags'

import type { WholesaleCategorySummary } from '@/types/wholesale'

export type { WholesaleCategorySummary }

export type WholesaleFacets = {
  colors: { label: string; count: number }[]
  materials: { label: string; count: number }[]
  priceMin: number
  priceMax: number
  total: number
}

function mapRow(r: Record<string, unknown>): WholesaleProductRow {
  return {
    ...(r as WholesaleProductRow),
    source_price: Number(r.source_price),
    sell_price: Number(r.sell_price),
    price_margin: Number(r.price_margin),
    view_count: Number(r.view_count ?? 0),
    featured: Boolean(r.featured ?? false),
    color_tags: Array.isArray(r.color_tags) ? (r.color_tags as string[]) : [],
    material_tags: Array.isArray(r.material_tags) ? (r.material_tags as string[]) : [],
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyProductFilters(q: any, opts: {
    categoryNames?: string[]
    categoryName?: string
    search?: string
    color?: string
    material?: string
    priceMin?: number
    priceMax?: number
  featuredOnly?: boolean
  includeInactive?: boolean
}) {
  let query = q
  if (!opts.includeInactive) query = query.eq('active', true)
  if (opts.categoryNames?.length) query = query.in('category_name', opts.categoryNames)
  else if (opts.categoryName) query = query.eq('category_name', opts.categoryName)
  if (opts.search?.trim()) query = query.ilike('name', `%${opts.search.trim()}%`)
  if (opts.color) {
    query = query.or(`color_tags.cs.{${opts.color}},name.ilike.%${opts.color}%`)
  }
  if (opts.material) {
    query = query.or(`material_tags.cs.{${opts.material}},name.ilike.%${opts.material}%`)
  }
  if (opts.priceMin != null && Number.isFinite(opts.priceMin)) {
    query = query.gte('sell_price', opts.priceMin)
  }
  if (opts.priceMax != null && Number.isFinite(opts.priceMax)) {
    query = query.lte('sell_price', opts.priceMax)
  }
  if (opts.featuredOnly) query = query.eq('featured', true)
  return query
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applySort(q: any, sort: WholesaleSort = 'name_asc') {
  switch (sort) {
    case 'price_asc':
      return q.order('sell_price', { ascending: true }).order('name')
    case 'price_desc':
      return q.order('sell_price', { ascending: false }).order('name')
    case 'name_desc':
      return q.order('name', { ascending: false })
    case 'newest':
      return q.order('imported_at', { ascending: false }).order('name')
    case 'oldest':
      return q.order('imported_at', { ascending: true }).order('name')
    case 'best_selling':
      return q.order('view_count', { ascending: false }).order('name')
    case 'featured':
      return q.order('view_count', { ascending: false }).order('name')
    default:
      return q.order('name', { ascending: true })
  }
}

export async function fetchWholesaleCategorySummaries(
  supabase: SupabaseClient,
  opts?: { includeInactive?: boolean },
): Promise<WholesaleCategorySummary[]> {
  let q = supabase.from('wholesale_products').select('category_name, active')
  if (!opts?.includeInactive) q = q.eq('active', true)
  const { data, error } = await q
  if (error) throw error

  const counts = new Map<string, number>()
  for (const row of data ?? []) {
    const name = String(row.category_name || 'SIN CATEGORÍA')
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es-AR'))
}

export async function fetchWholesaleFacets(
  supabase: SupabaseClient,
  opts: {
    categoryNames?: string[]
    search?: string
    color?: string
    material?: string
    priceMin?: number
    priceMax?: number
  },
): Promise<WholesaleFacets> {
  const baseFilter = {
    categoryNames: opts.categoryNames,
    search: opts.search,
    includeInactive: false,
  }

  let totalQ = applyProductFilters(
    supabase.from('wholesale_products').select('id', { count: 'exact', head: true }),
    baseFilter,
  )
  const { count: total, error: totalErr } = await totalQ
  if (totalErr) throw totalErr

  const colorCounts = await Promise.all(
    WHOLESALE_COLOR_FILTERS.map(async (label) => {
      let q = applyProductFilters(
        supabase.from('wholesale_products').select('id', { count: 'exact', head: true }),
        { ...baseFilter, color: label },
      )
      const { count } = await q
      return { label, count: count ?? 0 }
    }),
  )

  const materialCounts = await Promise.all(
    WHOLESALE_MATERIAL_FILTERS.map(async (label) => {
      let q = applyProductFilters(
        supabase.from('wholesale_products').select('id', { count: 'exact', head: true }),
        { ...baseFilter, material: label },
      )
      const { count } = await q
      return { label, count: count ?? 0 }
    }),
  )

  let minQ = applyProductFilters(
    supabase.from('wholesale_products').select('sell_price').limit(1),
    baseFilter,
  ).order('sell_price', { ascending: true })
  let maxQ = applyProductFilters(
    supabase.from('wholesale_products').select('sell_price').limit(1),
    baseFilter,
  ).order('sell_price', { ascending: false })

  const [{ data: minRow }, { data: maxRow }] = await Promise.all([minQ, maxQ])

  return {
    colors: colorCounts.filter((c) => c.count > 0),
    materials: materialCounts.filter((m) => m.count > 0),
    priceMin: Number(minRow?.[0]?.sell_price ?? 0),
    priceMax: Number(maxRow?.[0]?.sell_price ?? 0),
    total: total ?? 0,
  }
}

type WholesalePageOptions = {
  categoryNames?: string[]
  categoryName?: string
  search?: string
  color?: string
  material?: string
  priceMin?: number
  priceMax?: number
  sort?: WholesaleSort
  offset?: number
  limit?: number
  includeInactive?: boolean
  featuredOnly?: boolean
}

async function queryWholesalePage(
  supabase: SupabaseClient,
  columns: string,
  opts: WholesalePageOptions,
): Promise<{ rows: Record<string, unknown>[]; total: number }> {
  const offset = Math.max(0, opts.offset ?? 0)
  const limit = Math.min(48, Math.max(1, opts.limit ?? 12))
  const sort = opts.sort ?? 'name_asc'
  const featuredOnly = opts.featuredOnly ?? sort === 'featured'

  let q = applyProductFilters(
    supabase.from('wholesale_products').select(columns, { count: 'exact' }),
    { ...opts, featuredOnly },
  )
  q = applySort(q, sort)

  const { data, error, count } = await q.range(offset, offset + limit - 1)
  if (error) throw error
  return { rows: data ?? [], total: count ?? 0 }
}

/** Solo admin: incluye costo, margen y proveedor. Usar con service role. */
export async function fetchWholesaleProductsPage(
  supabase: SupabaseClient,
  opts: WholesalePageOptions,
): Promise<{ items: WholesaleProductRow[]; total: number }> {
  const { rows, total } = await queryWholesalePage(supabase, '*', opts)
  return { items: rows.map(mapRow), total }
}

const PUBLIC_WHOLESALE_COLUMNS =
  'id, name, category_name, sell_price, image_path, color_tags, material_tags, featured'

/** Vitrina pública: nunca pide ni devuelve costo, margen o proveedor. */
export async function fetchPublicWholesaleProductsPage(
  supabase: SupabaseClient,
  opts: Omit<WholesalePageOptions, 'includeInactive'>,
): Promise<{ items: PublicWholesaleProduct[]; total: number }> {
  const { rows, total } = await queryWholesalePage(supabase, PUBLIC_WHOLESALE_COLUMNS, opts)
  return {
    items: rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      category_name: String(r.category_name ?? ''),
      sell_price: Number(r.sell_price),
      image_path: (r.image_path as string | null) ?? null,
      color_tags: Array.isArray(r.color_tags) ? (r.color_tags as string[]) : [],
      material_tags: Array.isArray(r.material_tags) ? (r.material_tags as string[]) : [],
      featured: Boolean(r.featured),
    })),
    total,
  }
}

export async function incrementWholesaleViewCount(
  supabase: SupabaseClient,
  productId: string,
): Promise<void> {
  const { data } = await supabase
    .from('wholesale_products')
    .select('view_count')
    .eq('id', productId)
    .maybeSingle()
  if (!data) return
  await supabase
    .from('wholesale_products')
    .update({ view_count: Number(data.view_count ?? 0) + 1 })
    .eq('id', productId)
}

/** Listado completo (solo admin / scripts). */
export async function fetchWholesaleProducts(
  supabase: SupabaseClient,
  opts?: { includeInactive?: boolean },
): Promise<WholesaleProductRow[]> {
  let q = supabase.from('wholesale_products').select('*')
  if (!opts?.includeInactive) q = q.eq('active', true)
  const { data, error } = await q
  if (error) throw error

  const rows = (data ?? []).map((r) => mapRow(r as Record<string, unknown>))
  return rows.sort((a, b) => {
    const c = a.category_name.localeCompare(b.category_name, 'es-AR')
    if (c !== 0) return c
    return a.name.localeCompare(b.name, 'es-AR', { sensitivity: 'base' })
  })
}

export function groupWholesaleByCategory(products: WholesaleProductRow[]) {
  const map = new Map<string, WholesaleProductRow[]>()
  for (const p of products) {
    const cat = p.category_name || 'SIN CATEGORÍA'
    if (!map.has(cat)) map.set(cat, [])
    map.get(cat)!.push(p)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es-AR'))
    .map(([name, items]) => ({
      name,
      items: [...items].sort((x, y) =>
        x.name.localeCompare(y.name, 'es-AR', { sensitivity: 'base' }),
      ),
    }))
}
