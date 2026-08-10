/** Árbol de categorías alineado con blingbiju.mitiendanube.com */
export type WholesaleCategoryNode = {
  label: string
  /** Texto en menú / breadcrumb (como Bling) */
  navLabel?: string
  slug: string
  /** Valores de category_name en wholesale_products */
  dbNames: string[]
  children?: WholesaleCategoryNode[]
}

/** Links del menú Productos (orden Bling). */
export const WHOLESALE_NAV_LINKS: { label: string; slug: string; indent?: boolean }[] = [
  { label: 'AROS', slug: 'aros' },
  { label: 'PIERCING', slug: 'piercing', indent: true },
  { label: 'aros abridores', slug: 'aros-abridores', indent: true },
  { label: 'CADENA', slug: 'cadena' },
  { label: 'DIJE', slug: 'dije' },
  { label: 'PULSERAS', slug: 'pulseras' },
  { label: 'ANILLO', slug: 'anillo' },
  { label: 'CORONA', slug: 'corona' },
  { label: 'tocado para el pelo', slug: 'tocado-pelo', indent: true },
  { label: 'EXHIBIDOR', slug: 'exhibidor' },
  { label: 'ACERO QUIRÚRGICO', slug: 'acero-quirurgico' },
  { label: 'ACERO QUIRÚRGICO', slug: 'acero-quirurgico-linea', indent: true },
  { label: 'ACERO QUIRURGICO BLANCO', slug: 'acero-blanco', indent: true },
  { label: 'ACERO QUIRURGICO DORADO', slug: 'acero-dorado', indent: true },
  { label: 'Bronce', slug: 'bronce' },
  { label: 'Bronce Plateado', slug: 'bronce-plateado', indent: true },
  { label: 'Bronce Dorado', slug: 'bronce-dorado', indent: true },
  { label: 'Bronce Blanco', slug: 'bronce-blanco', indent: true },
  { label: 'ACCESORIO PELO', slug: 'accesorio-pelo' },
  { label: 'Riñonera', slug: 'rinonera' },
  { label: 'MAKE UP Y UÑA', slug: 'make-up' },
  { label: 'OFERTAS', slug: 'ofertas' },
]

/** Categorías rápidas en barra horizontal (las principales). */
export const WHOLESALE_QUICK_CATEGORIES = [
  'aros',
  'cadena',
  'dije',
  'pulseras',
  'anillo',
  'corona',
  'exhibidor',
  'acero-quirurgico',
  'bronce',
  'ofertas',
] as const

export const WHOLESALE_CATEGORY_TREE: WholesaleCategoryNode[] = [
  {
    label: 'AROS',
    slug: 'aros',
    dbNames: ['AROS'],
    children: [
      { label: 'PIERCING', navLabel: 'PIERCING', slug: 'piercing', dbNames: ['PIERCING'] },
      {
        label: 'AROS ABRIDORES',
        navLabel: 'aros abridores',
        slug: 'aros-abridores',
        dbNames: ['AROS ABRIDORES'],
      },
    ],
  },
  { label: 'CADENA', slug: 'cadena', dbNames: ['CADENA'] },
  { label: 'DIJE', slug: 'dije', dbNames: ['DIJE'] },
  { label: 'PULSERAS', slug: 'pulseras', dbNames: ['PULSERAS'] },
  { label: 'ANILLO', slug: 'anillo', dbNames: ['ANILLO'] },
  {
    label: 'CORONA',
    slug: 'corona',
    dbNames: ['CORONA'],
    children: [
      {
        label: 'TOCADO PELO',
        navLabel: 'tocado para el pelo',
        slug: 'tocado-pelo',
        dbNames: ['TOCADO PELO'],
      },
    ],
  },
  { label: 'EXHIBIDOR', slug: 'exhibidor', dbNames: ['EXHIBIDOR'] },
  {
    label: 'ACERO QUIRÚRGICO',
    slug: 'acero-quirurgico',
    dbNames: ['ACERO QUIRÚRGICO'],
    children: [
      {
        label: 'ACERO QUIRÚRGICO',
        navLabel: 'ACERO QUIRÚRGICO',
        slug: 'acero-quirurgico-linea',
        dbNames: ['ACERO QUIRÚRGICO'],
      },
      {
        label: 'ACERO BLANCO',
        navLabel: 'ACERO QUIRURGICO BLANCO',
        slug: 'acero-blanco',
        dbNames: ['ACERO BLANCO'],
      },
      {
        label: 'ACERO DORADO',
        navLabel: 'ACERO QUIRURGICO DORADO',
        slug: 'acero-dorado',
        dbNames: ['ACERO DORADO'],
      },
    ],
  },
  {
    label: 'BRONCE',
    navLabel: 'Bronce',
    slug: 'bronce',
    dbNames: ['BRONCE'],
    children: [
      {
        label: 'BRONCE PLATEADO',
        navLabel: 'Bronce Plateado',
        slug: 'bronce-plateado',
        dbNames: ['BRONCE PLATEADO'],
      },
      {
        label: 'BRONCE DORADO',
        navLabel: 'Bronce Dorado',
        slug: 'bronce-dorado',
        dbNames: ['BRONCE DORADO'],
      },
      {
        label: 'BRONCE BLANCO',
        navLabel: 'Bronce Blanco',
        slug: 'bronce-blanco',
        dbNames: ['BRONCE BLANCO'],
      },
    ],
  },
  { label: 'ACCESORIO PELO', slug: 'accesorio-pelo', dbNames: ['ACCESORIO PELO'] },
  { label: 'RIÑONERA', navLabel: 'Riñonera', slug: 'rinonera', dbNames: ['RIÑONERA'] },
  { label: 'MAKE UP Y UÑA', slug: 'make-up', dbNames: ['MAKE UP Y UÑA'] },
  { label: 'OFERTAS', slug: 'ofertas', dbNames: ['OFERTAS'] },
]

export function categoryDisplayLabel(node: WholesaleCategoryNode): string {
  return node.navLabel ?? node.label
}

export function flattenCategoryNodes(nodes: WholesaleCategoryNode[] = WHOLESALE_CATEGORY_TREE): WholesaleCategoryNode[] {
  const out: WholesaleCategoryNode[] = []
  for (const n of nodes) {
    out.push(n)
    if (n.children?.length) out.push(...flattenCategoryNodes(n.children))
  }
  return out
}

/** dbNames para filtrar productos (incluye subcategorías si es nodo padre). */
export function resolveCategoryDbNames(slug: string | null | undefined): string[] | null {
  if (!slug || slug === 'todos' || slug === 'productos') return null
  const flat = flattenCategoryNodes()
  const node = flat.find((n) => n.slug === slug)
  if (!node) return null

  const names = new Set<string>(node.dbNames)
  const parent = WHOLESALE_CATEGORY_TREE.find(
    (p) => p.slug === slug || p.children?.some((c) => c.slug === slug),
  )
  if (parent?.slug === slug && parent.children?.length) {
    for (const ch of parent.children) {
      for (const db of ch.dbNames) names.add(db)
    }
  }
  return [...names]
}

export function findCategoryBySlug(slug: string | null | undefined): WholesaleCategoryNode | null {
  if (!slug || slug === 'todos' || slug === 'productos') return null
  return flattenCategoryNodes().find((n) => n.slug === slug) ?? null
}

export function categoryHref(slug: string): string {
  return `/por-mayor?cat=${slug}`
}
