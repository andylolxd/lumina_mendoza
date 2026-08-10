import type { SupabaseClient } from '@supabase/supabase-js'
import { discoverAllBlingProducts } from '@/lib/bling-import'
import { applyWholesaleMargin, WHOLESALE_DEFAULT_MARGIN } from '@/lib/wholesale-pricing'
import { extractTagsFromProductName } from '@/lib/wholesale-tags'
import type { BlingCatalogItem } from '@/types/wholesale'

const BUCKET = 'product-images'
const SUPPLIER = 'bling'

export type WholesaleImportResult = {
  discovered: number
  imported: number
  updated: number
  skipped: number
  failed: number
  errors: string[]
}

function wholesaleImagePath(slug: string): string {
  const safe = slug.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
  return `wholesale/${SUPPLIER}/${safe}.webp`
}

async function downloadImageBuffer(imageUrl: string): Promise<Buffer | null> {
  try {
    const res = await fetch(imageUrl, {
      headers: { 'User-Agent': 'LuminaMendozaWholesaleImport/1.0' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    return buf.length > 500 ? buf : null
  } catch {
    return null
  }
}

async function uploadWholesaleImage(
  supabase: SupabaseClient,
  slug: string,
  imageUrl: string | null,
): Promise<string | null> {
  if (!imageUrl) return null
  const path = wholesaleImagePath(slug)
  const buffer = await downloadImageBuffer(imageUrl)
  if (!buffer) return null

  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    upsert: true,
    contentType: 'image/webp',
    cacheControl: '31536000',
  })
  if (error) throw new Error(`Storage ${path}: ${error.message}`)
  return path
}

async function upsertWholesaleRow(
  supabase: SupabaseClient,
  item: BlingCatalogItem,
  margin: number,
  imagePath: string | null,
): Promise<'inserted' | 'updated'> {
  const sellPrice = applyWholesaleMargin(item.sourcePrice, margin)
  const tags = extractTagsFromProductName(item.name)
  const row = {
    name: item.name,
    category_name: item.categoryName,
    supplier_name: SUPPLIER,
    supplier_slug: item.supplierSlug,
    supplier_url: item.supplierUrl,
    source_price: item.sourcePrice,
    sell_price: sellPrice,
    price_margin: margin,
    image_path: imagePath,
    color_tags: tags.color_tags,
    material_tags: tags.material_tags,
    active: true,
  }

  const { data: existing } = await supabase
    .from('wholesale_products')
    .select('id, image_path')
    .eq('supplier_name', SUPPLIER)
    .eq('supplier_slug', item.supplierSlug)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from('wholesale_products')
      .update({
        ...row,
        image_path: imagePath ?? existing.image_path,
      })
      .eq('id', existing.id)
    if (error) throw error
    return 'updated'
  }

  const { error } = await supabase.from('wholesale_products').insert(row)
  if (error) throw error
  return 'inserted'
}

/** Importa catálogo Bling: descubre, descarga imágenes y upsert en wholesale_products. */
export async function runBlingWholesaleImport(
  supabase: SupabaseClient,
  opts?: {
    margin?: number
    onProgress?: (msg: string) => void
    items?: BlingCatalogItem[]
  },
): Promise<WholesaleImportResult> {
  const margin = opts?.margin ?? WHOLESALE_DEFAULT_MARGIN
  const onProgress = opts?.onProgress
  const errors: string[] = []
  let imported = 0
  let updated = 0
  let skipped = 0
  let failed = 0

  const catalog = opts?.items ?? (await discoverAllBlingProducts(onProgress))
  onProgress?.(`Importando ${catalog.length} productos (margen ×${margin})…`)

  for (let i = 0; i < catalog.length; i++) {
    const item = catalog[i]!
    onProgress?.(`[${i + 1}/${catalog.length}] ${item.name.slice(0, 50)}…`)
    try {
      let imagePath: string | null = null
      if (item.imageUrl) {
        imagePath = await uploadWholesaleImage(supabase, item.supplierSlug, item.imageUrl)
      }
      const action = await upsertWholesaleRow(supabase, item, margin, imagePath)
      if (action === 'inserted') imported++
      else updated++
      if (!imagePath && item.imageUrl) skipped++
    } catch (e) {
      failed++
      errors.push(`${item.supplierSlug}: ${e instanceof Error ? e.message : String(e)}`)
    }
    await new Promise((r) => setTimeout(r, 120))
  }

  return {
    discovered: catalog.length,
    imported,
    updated,
    skipped,
    failed,
    errors: errors.slice(0, 30),
  }
}
