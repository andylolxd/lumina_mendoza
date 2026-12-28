/**
 * Elimina archivos en product-images que no están en products.image_path ni image_gallery.
 * Uso: node scripts/cleanup-orphan-product-images.cjs        (solo lista)
 *      node scripts/cleanup-orphan-product-images.cjs --apply (borra)
 */
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local')
  if (!fs.existsSync(envPath)) {
    throw new Error('No existe .env.local')
  }
  const out = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    let v = trimmed.slice(idx + 1).trim()
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1)
    }
    out[trimmed.slice(0, idx).trim()] = v
  }
  return out
}

/** Supabase devuelve como máximo 1000 filas por consulta: sin paginar, el resto parecería huérfano. */
async function selectAll(sb, table, columns) {
  const rows = []
  for (;;) {
    const { data, error } = await sb
      .from(table)
      .select(columns)
      .order('id')
      .range(rows.length, rows.length + 999)
    if (error) throw error
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

async function listAllObjects(sb, bucket) {
  const { data: top, error } = await sb.storage.from(bucket).list('', { limit: 1000 })
  if (error) throw error
  const all = []
  const folders = []
  for (const entry of top ?? []) (entry.id ? all : folders).push(entry.name)
  // Hay una carpeta por producto: se revisan de a 10 para no tardar minutos.
  for (let i = 0; i < folders.length; i += 10) {
    const batch = folders.slice(i, i + 10)
    const lists = await Promise.all(batch.map((name) => listPrefix(sb, bucket, name)))
    for (const list of lists) all.push(...list)
  }
  return all
}

async function listPrefix(sb, bucket, prefix) {
  const paths = []
  let offset = 0
  const limit = 1000
  for (;;) {
    const { data, error } = await sb.storage.from(bucket).list(prefix, {
      limit,
      offset,
      sortBy: { column: 'name', order: 'asc' },
    })
    if (error) throw error
    if (!data?.length) break
    for (const entry of data) {
      const full = `${prefix}/${entry.name}`
      if (entry.id) paths.push(full)
      else {
        const nested = await listPrefix(sb, bucket, full)
        paths.push(...nested)
      }
    }
    if (data.length < limit) break
    offset += limit
  }
  return paths
}

async function main() {
  const apply = process.argv.includes('--apply')
  const env = loadEnvLocal()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local')
  }

  const sb = createClient(url, key)
  const bucket = 'product-images'

  const products = await selectAll(sb, 'products', 'image_path, image_gallery')
  // Las fotos por mayor viven en el mismo bucket.
  const wholesale = await selectAll(sb, 'wholesale_products', 'image_path')

  const referenced = new Set()
  for (const row of [...products, ...wholesale]) {
    if (row.image_path?.trim()) referenced.add(row.image_path.trim())
    const gallery = row.image_gallery
    if (Array.isArray(gallery)) {
      for (const g of gallery) {
        if (typeof g === 'string' && g.trim()) referenced.add(g.trim())
      }
    }
  }

  console.log('Listando objetos en storage…')
  const objects = await listAllObjects(sb, bucket)
  const orphans = objects.filter((name) => !referenced.has(name))

  console.log(`Objetos en bucket: ${objects.length}`)
  console.log(`Referencias en DB: ${referenced.size}`)
  console.log(`Huérfanos: ${orphans.length}`)

  if (orphans.length === 0) {
    console.log('Nada que limpiar.')
    return
  }

  for (const name of orphans.slice(0, 20)) {
    console.log(`  - ${name}`)
  }
  if (orphans.length > 20) {
    console.log(`  … y ${orphans.length - 20} más`)
  }

  if (!apply) {
    console.log('\nModo vista previa. Para borrar: node scripts/cleanup-orphan-product-images.cjs --apply')
    return
  }

  const batchSize = 50
  let removed = 0
  for (let i = 0; i < orphans.length; i += batchSize) {
    const batch = orphans.slice(i, i + batchSize)
    const { error } = await sb.storage.from(bucket).remove(batch)
    if (error) throw error
    removed += batch.length
    console.log(`Eliminados ${removed}/${orphans.length}`)
  }
  console.log('Listo.')
}

main().catch((e) => {
  console.error(e.message || e)
  process.exit(1)
})
