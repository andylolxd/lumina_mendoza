/**
 * Rellena color_tags y material_tags en wholesale_products desde el nombre.
 * Uso: npm run wholesale:backfill-tags
 */
const fs = require('fs')
const path = require('path')
const { createClient } = require('@supabase/supabase-js')

function loadEnvLocal() {
  const envPath = path.join(__dirname, '..', '.env.local')
  if (!fs.existsSync(envPath)) throw new Error('No existe .env.local')
  const env = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '')
  }
  return env
}

const PAGE = 200

const COLOR_FILTERS = [
  'Plateado', 'Dorado', 'Acero quirúrgico', 'Acero blanco', 'Acero dorado',
  'Blanco', 'Negro', 'Rosa', 'Rojo', 'Verde', 'Violeta', 'Celeste', 'Fucsia', 'Multicolor',
]
const MATERIAL_FILTERS = ['Acero quirúrgico', 'Acero blanco', 'Acero dorado', 'Bronce', 'Cobre']

function extractTags(name) {
  const lower = name.toLowerCase()
  const color_tags = []
  const material_tags = []
  for (const c of COLOR_FILTERS) {
    if (lower.includes(c.toLowerCase())) color_tags.push(c)
  }
  for (const m of MATERIAL_FILTERS) {
    if (lower.includes(m.toLowerCase())) material_tags.push(m)
  }
  if (lower.includes('platead') && !color_tags.includes('Plateado')) color_tags.push('Plateado')
  if (lower.includes('dorad') && !color_tags.includes('Dorado')) color_tags.push('Dorado')
  return { color_tags: [...new Set(color_tags)], material_tags: [...new Set(material_tags)] }
}

async function main() {
  const env = loadEnvLocal()
  const url = env.NEXT_PUBLIC_SUPABASE_URL
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local')
    process.exit(1)
  }
  const supabase = createClient(url, key)
  let offset = 0
  let updated = 0
  while (true) {
    const { data, error } = await supabase
      .from('wholesale_products')
      .select('id, name')
      .range(offset, offset + PAGE - 1)
    if (error) throw error
    if (!data?.length) break
    for (const row of data) {
      const tags = extractTags(row.name)
      const { error: upErr } = await supabase
        .from('wholesale_products')
        .update(tags)
        .eq('id', row.id)
      if (upErr) throw upErr
      updated++
    }
    offset += data.length
    console.log(`Actualizados ${updated}…`)
    if (data.length < PAGE) break
  }
  console.log(`Listo: ${updated} productos con tags.`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
