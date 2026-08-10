/** Colores principales para filtro (como Bling). */
export const WHOLESALE_COLOR_FILTERS = [
  'Plateado',
  'Dorado',
  'Acero quirúrgico',
  'Acero blanco',
  'Acero dorado',
  'Blanco',
  'Negro',
  'Rosa',
  'Rojo',
  'Verde',
  'Violeta',
  'Celeste',
  'Fucsia',
  'Multicolor',
] as const

export const WHOLESALE_MATERIAL_FILTERS = [
  'Acero quirúrgico',
  'Acero blanco',
  'Acero dorado',
  'Bronce',
  'Cobre',
] as const

export type WholesaleSort =
  | 'featured'
  | 'best_selling'
  | 'price_asc'
  | 'price_desc'
  | 'name_asc'
  | 'name_desc'
  | 'newest'
  | 'oldest'

export const WHOLESALE_SORT_OPTIONS: { value: WholesaleSort; label: string }[] = [
  { value: 'featured', label: 'Destacado' },
  { value: 'best_selling', label: 'Más vendidos' },
  { value: 'price_asc', label: 'Precio: menor a mayor' },
  { value: 'price_desc', label: 'Precio: mayor a menor' },
  { value: 'name_asc', label: 'A - Z' },
  { value: 'name_desc', label: 'Z - A' },
  { value: 'newest', label: 'Más nuevo al más viejo' },
  { value: 'oldest', label: 'Más viejo al más nuevo' },
]

function normalizeTag(s: string): string {
  return s.trim().replace(/\s+/g, ' ')
}

export function extractTagsFromProductName(name: string): {
  color_tags: string[]
  material_tags: string[]
} {
  const lower = name.toLowerCase()
  const color_tags: string[] = []
  const material_tags: string[] = []

  for (const c of WHOLESALE_COLOR_FILTERS) {
    if (lower.includes(c.toLowerCase())) color_tags.push(c)
  }

  for (const m of WHOLESALE_MATERIAL_FILTERS) {
    if (lower.includes(m.toLowerCase())) material_tags.push(m)
  }

  if (lower.includes('platead') && !color_tags.includes('Plateado')) color_tags.push('Plateado')
  if (lower.includes('dorad') && !color_tags.includes('Dorado')) color_tags.push('Dorado')

  return {
    color_tags: [...new Set(color_tags.map(normalizeTag))],
    material_tags: [...new Set(material_tags.map(normalizeTag))],
  }
}
