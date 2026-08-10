import type { BlingCatalogItem } from '@/types/wholesale'

export const BLING_BASE = 'https://blingbiju.mitiendanube.com'

/** Categorías de Bling a recorrer (todas las de joyería / accesorios). */
export const BLING_CATEGORY_SEEDS: { url: string; label: string }[] = [
  { url: `${BLING_BASE}/productos/`, label: 'PRODUCTOS' },
  { url: `${BLING_BASE}/aros/`, label: 'AROS' },
  { url: `${BLING_BASE}/aros/piercing1/`, label: 'PIERCING' },
  { url: `${BLING_BASE}/aros/aros-abridores/`, label: 'AROS ABRIDORES' },
  { url: `${BLING_BASE}/collar/`, label: 'CADENA' },
  { url: `${BLING_BASE}/dije/`, label: 'DIJE' },
  { url: `${BLING_BASE}/pulseras/`, label: 'PULSERAS' },
  { url: `${BLING_BASE}/anillo/`, label: 'ANILLO' },
  { url: `${BLING_BASE}/coronas/`, label: 'CORONA' },
  { url: `${BLING_BASE}/coronas/tocado-para-el-pelo/`, label: 'TOCADO PELO' },
  { url: `${BLING_BASE}/exhibidor/`, label: 'EXHIBIDOR' },
  { url: `${BLING_BASE}/acero-quirurgico/`, label: 'ACERO QUIRÚRGICO' },
  { url: `${BLING_BASE}/acero-quirurgico/acero-quirurgico1/`, label: 'ACERO QUIRÚRGICO' },
  { url: `${BLING_BASE}/acero-quirurgico/acero-quirurgico-blanco/`, label: 'ACERO BLANCO' },
  { url: `${BLING_BASE}/acero-quirurgico/acero-quirurgico-dorado/`, label: 'ACERO DORADO' },
  { url: `${BLING_BASE}/bronce/`, label: 'BRONCE' },
  { url: `${BLING_BASE}/bronce/bronce-plateado/`, label: 'BRONCE PLATEADO' },
  { url: `${BLING_BASE}/bronce/bronce-dorado/`, label: 'BRONCE DORADO' },
  { url: `${BLING_BASE}/bronce/bronce-blanco/`, label: 'BRONCE BLANCO' },
  { url: `${BLING_BASE}/accesorio-pelo/`, label: 'ACCESORIO PELO' },
  { url: `${BLING_BASE}/rinonera/`, label: 'RIÑONERA' },
  { url: `${BLING_BASE}/make-up/`, label: 'MAKE UP Y UÑA' },
  { url: `${BLING_BASE}/ofertas/`, label: 'OFERTAS' },
]

const FETCH_HEADERS = {
  'User-Agent': 'LuminaMendozaWholesaleImport/1.0',
  Accept: 'text/html,application/xhtml+xml',
}

function decodeJsonString(raw: string): string {
  return raw.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16)),
  )
}

function slugFromProductUrl(url: string): string | null {
  try {
    const u = new URL(url)
    const parts = u.pathname.split('/').filter(Boolean)
    const idx = parts.indexOf('productos')
    if (idx === -1 || !parts[idx + 1]) return null
    return parts[idx + 1].replace(/\/$/, '')
  } catch {
    return null
  }
}

/** Imagen en mayor resolución del CDN Tiendanube. */
export function blingImageToLargeUrl(imageUrl: string | null): string | null {
  if (!imageUrl) return null
  let url = imageUrl.startsWith('//') ? `https:${imageUrl}` : imageUrl
  if (url.includes('empty-placeholder')) return null
  url = url.replace(/-\d+-0\.webp$/i, '-1024-1024.webp')
  url = url.replace(/-\d+-0\.jpg$/i, '-1024-1024.jpg')
  return url
}

/** Extrae productos del JSON-LD embebido en listados Tiendanube. */
export function parseBlingListingHtml(html: string, categoryName: string): BlingCatalogItem[] {
  const out: BlingCatalogItem[] = []
  const chunks = html.split('"@type": "Product"')
  for (let i = 1; i < chunks.length; i++) {
    const block = chunks[i] ?? ''
    const nameRaw = block.match(/"name":\s*"((?:\\.|[^"\\])*)"/)?.[1]
    const imageRaw = block.match(/"image":\s*"((?:\\.|[^"\\])*)"/)?.[1]
    const priceRaw = block.match(/"price":\s*"([0-9.]+)"/)?.[1]
    const urlRaw =
      block.match(/"url":\s*"((?:\\.|[^"\\])*)"/)?.[1] ??
      block.match(/"@id":\s*"((?:\\.|[^"\\])*)"/)?.[1]

    if (!nameRaw || !priceRaw || !urlRaw) continue

    const name = decodeJsonString(nameRaw).trim()
    const supplierUrl = decodeJsonString(urlRaw).trim()
    const supplierSlug = slugFromProductUrl(supplierUrl)
    if (!supplierSlug) continue

    const sourcePrice = Number(priceRaw)
    if (!Number.isFinite(sourcePrice) || sourcePrice <= 0) continue

    const imageUrl = imageRaw ? blingImageToLargeUrl(decodeJsonString(imageRaw)) : null

    out.push({
      name,
      categoryName,
      supplierSlug,
      supplierUrl,
      sourcePrice,
      imageUrl,
    })
  }
  return out
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: FETCH_HEADERS, cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status} al leer ${url}`)
  return res.text()
}

/** Descubre todos los productos únicos de Bling (paginación incluida). */
export async function discoverAllBlingProducts(
  onProgress?: (msg: string) => void,
): Promise<BlingCatalogItem[]> {
  const bySlug = new Map<string, BlingCatalogItem>()

  for (const seed of BLING_CATEGORY_SEEDS) {
    let page = 1
    let emptyStreak = 0

    while (emptyStreak < 2 && page <= 80) {
      const pageUrl = page === 1 ? seed.url : `${seed.url}?page=${page}`
      onProgress?.(`Leyendo ${seed.label} — página ${page}`)
      let html: string
      try {
        html = await fetchHtml(pageUrl)
      } catch (e) {
        onProgress?.(`Error en ${pageUrl}: ${e instanceof Error ? e.message : e}`)
        break
      }

      const found = parseBlingListingHtml(html, seed.label)
      if (found.length === 0) break

      let added = 0
      for (const item of found) {
        if (!bySlug.has(item.supplierSlug)) {
          bySlug.set(item.supplierSlug, item)
          added++
        }
      }

      if (added === 0) emptyStreak++
      else emptyStreak = 0

      page++
      await new Promise((r) => setTimeout(r, 350))
    }
  }

  return [...bySlug.values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'es-AR', { sensitivity: 'base' }),
  )
}

export function applyPriceMargin(sourcePrice: number, margin: number): number {
  return Math.round(sourcePrice * margin)
}
