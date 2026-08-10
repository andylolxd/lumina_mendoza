/**
 * Importa catálogo por mayor desde Bling (Tiendanube).
 * Uso: npm run import:bling
 *      npm run import:bling -- --margin=2.5
 */
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

const BLING_BASE = 'https://blingbiju.mitiendanube.com'
const BLING_CATEGORY_SEEDS = [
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

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local')
  if (!fs.existsSync(envPath)) throw new Error('No existe .env.local')
  const env = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
  return env
}

function parseMargin(argv) {
  for (const arg of argv) {
    const m = String(arg).match(/^--margin=(.+)$/)
    if (m) {
      const n = Number(m[1])
      if (Number.isFinite(n) && n > 0) return n
    }
  }
  return 1.6
}

function decodeJsonString(raw) {
  return raw.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16)),
  )
}

function slugFromProductUrl(url) {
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

function blingImageToLargeUrl(imageUrl) {
  if (!imageUrl) return null
  let url = imageUrl.startsWith('//') ? `https:${imageUrl}` : imageUrl
  if (url.includes('empty-placeholder')) return null
  url = url.replace(/-\d+-0\.webp$/i, '-1024-1024.webp')
  return url
}

function parseBlingListingHtml(html, categoryName) {
  const out = []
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
    out.push({ name, categoryName, supplierSlug, supplierUrl, sourcePrice, imageUrl })
  }
  return out
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'LuminaMendozaWholesaleImport/1.0', Accept: 'text/html' },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

async function discoverAll(onProgress) {
  const bySlug = new Map()
  for (const seed of BLING_CATEGORY_SEEDS) {
    let page = 1
    let emptyStreak = 0
    while (emptyStreak < 2 && page <= 80) {
      const pageUrl = page === 1 ? seed.url : `${seed.url}?page=${page}`
      onProgress(`Leyendo ${seed.label} p.${page}`)
      let html
      try {
        html = await fetchHtml(pageUrl)
      } catch (e) {
        onProgress(`  omitido: ${e.message}`)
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
      await new Promise((r) => setTimeout(r, 300))
    }
  }
  return [...bySlug.values()]
}

async function main() {
  const env = loadEnvLocal()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY')

  const margin = parseMargin(process.argv.slice(2))
  console.log(`Margen: ×${margin}`)

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const catalog = await discoverAll((msg) => console.log(msg))
  console.log(`\nDescubiertos: ${catalog.length} productos`)

  let imported = 0
  let updated = 0
  let failed = 0

  for (let i = 0; i < catalog.length; i++) {
    const item = catalog[i]
    process.stdout.write(`\r[${i + 1}/${catalog.length}] ${item.name.slice(0, 45).padEnd(45)}`)
    try {
      let imagePath = null
      if (item.imageUrl) {
        const res = await fetch(item.imageUrl, {
          headers: { 'User-Agent': 'LuminaMendozaWholesaleImport/1.0' },
        })
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer())
          if (buf.length > 500) {
            const safe = item.supplierSlug.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
            imagePath = `wholesale/bling/${safe}.webp`
            const { error: upErr } = await supabase.storage
              .from('product-images')
              .upload(imagePath, buf, { upsert: true, contentType: 'image/webp' })
            if (upErr) imagePath = null
          }
        }
      }

      const sellPrice = Math.round(item.sourcePrice * margin)
      const row = {
        name: item.name,
        category_name: item.categoryName,
        supplier_name: 'bling',
        supplier_slug: item.supplierSlug,
        supplier_url: item.supplierUrl,
        source_price: item.sourcePrice,
        sell_price: sellPrice,
        price_margin: margin,
        image_path: imagePath,
        active: true,
      }

      const { data: existing } = await supabase
        .from('wholesale_products')
        .select('id, image_path')
        .eq('supplier_name', 'bling')
        .eq('supplier_slug', item.supplierSlug)
        .maybeSingle()

      if (existing) {
        await supabase
          .from('wholesale_products')
          .update({ ...row, image_path: imagePath ?? existing.image_path })
          .eq('id', existing.id)
        updated++
      } else {
        await supabase.from('wholesale_products').insert(row)
        imported++
      }
    } catch (e) {
      failed++
      console.error(`\nError ${item.supplierSlug}:`, e.message || e)
    }
    await new Promise((r) => setTimeout(r, 80))
  }

  console.log(`\n\nListo — nuevos: ${imported}, actualizados: ${updated}, fallos: ${failed}`)
}

main().catch((e) => {
  console.error(e.message || e)
  process.exit(1)
})
