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

async function listAllObjects(sb, bucket) {
  const { data: top, error } = await sb.storage.from(bucket).list('', { limit: 1000 })
  if (error) throw error
  const all = []
  for (const entry of top ?? []) {
    if (entry.id) {
      all.push(entry.name)
      continue
    }
    all.push(...(await listPrefix(sb, bucket, entry.name)))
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

  const { data: products, error: pErr } = await sb
    .from('products')
    .select('image_path, image_gallery')
  if (pErr) throw pErr

  const referenced = new Set()
  for (const row of products ?? []) {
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
