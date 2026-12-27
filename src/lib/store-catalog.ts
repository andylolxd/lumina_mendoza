import { sentenceLabel } from '@/lib/format'
import { normalizeText, slugify } from '@/lib/store-categories'
import { isCategoryHiddenOnStorefront } from '@/lib/store-hidden-categories'
import type { CategoryRow, ProductRow } from '@/types/catalog'

export type StoreCategoryMeta = { id: string; name: string; sortOrder: number }

export type StoreItem = {
  product: ProductRow
  category: StoreCategoryMeta
  categorySlug: string
  /** Subcategoría; null cuando la subcategoría es solo un precio («8000»). */
  type: string | null
  searchText: string
}

export type StoreCategory = StoreCategoryMeta & { slug: string; label: string; count: number }

function byOrder<T extends { sort_order: number }>(arr: T[] | null | undefined): T[] {
  return [...(arr ?? [])].sort((a, b) => a.sort_order - b.sort_order)
}

function isPriceName(name: string): boolean {
  return /^[\s$.\d]+$/.test(name)
}

function isEllos(name: string): boolean {
  return /^ellos?$/.test(normalizeText(name))
}

/** Aplana categoría → subcategoría → precio en una sola lista filtrable. */
export function buildCatalog(rows: CategoryRow[]): {
  categories: StoreCategory[]
  items: StoreItem[]
} {
  const visible = byOrder(rows).filter((c) => !isCategoryHiddenOnStorefront(c.name))
  const sorted = [
    ...visible.filter((c) => !isEllos(c.name)),
    ...visible.filter((c) => isEllos(c.name)),
  ]

  const items: StoreItem[] = []
  const categories: StoreCategory[] = []
  for (const c of sorted) {
    const category = { id: c.id, name: c.name, sortOrder: c.sort_order }
    const slug = slugify(c.name)
    const before = items.length
    for (const s of byOrder(c.subcategories)) {
      const type = isPriceName(s.name) ? null : s.name
      const products = [
        ...byOrder(s.products),
        ...byOrder(s.subsubcategorias).flatMap((ss) => byOrder(ss.products)),
      ]
      for (const product of products) {
        if (!product.active) continue
        items.push({
          product,
          category,
          categorySlug: slug,
          type,
          searchText: normalizeText(
            `${product.name} ${product.description ?? ''} ${c.name} ${type ?? ''}`,
          ),
        })
      }
    }
    const count = items.length - before
    if (count > 0) categories.push({ ...category, slug, label: sentenceLabel(c.name), count })
  }
  return { categories, items }
}

const PRODUCT_KEY = /(?:^|-)([0-9a-f]{8})$/

/** /producto/anillo-ojo-turco-1a2b3c4d: el nombre es para leer; el producto se busca por el código final. */
export function productPath(p: Pick<ProductRow, 'id' | 'name'>): string {
  return `/producto/${[slugify(p.name), p.id.slice(0, 8)].filter(Boolean).join('-')}`
}

export function findItemBySlug(items: StoreItem[], slug: string): StoreItem | null {
  const key = PRODUCT_KEY.exec(slug)?.[1]
  return key ? (items.find((it) => it.product.id.startsWith(key)) ?? null) : null
}

/** «Anillos» → «Anillo». Los aritos se venden de a par y quedan en plural. */
function singular(s: string): string {
  return s.replace(/^(anillo|cadena|pulsera|tobillera|dije|dorado|dorada|plateado|plateada)s$/i, '$1')
}

/** «Anillo dorado», «Aritos dorados», «Cadena con dije», «Aros para hombre». */
export function productKind(item: StoreItem): string {
  const category = sentenceLabel(item.category.name)
  const type = item.type ? sentenceLabel(item.type) : null
  if (isEllos(item.category.name)) return type ? `${type} para hombre` : 'Accesorio para hombre'
  const one = singular(category)
  if (!type) return one
  if (!/^(dorad|platead)[oa]s?$/i.test(type)) return type
  const color = type.toLocaleLowerCase('es-AR')
  return `${one} ${one === category ? color : singular(color)}`
}

/** Mismo tipo y precio más cercano, a partir del siguiente en el catálogo: todos terminan enlazados. */
export function relatedItems(items: StoreItem[], current: StoreItem, max = 8): StoreItem[] {
  const i = items.indexOf(current)
  const others = [...items.slice(i + 1), ...items.slice(0, i)].filter(
    (it) => it.category.id === current.category.id,
  )
  const price = Number(current.product.price)
  const distance = (it: StoreItem) =>
    (it.type === current.type ? 0 : 1_000_000) + Math.abs(Number(it.product.price) - price)
  return others.sort((a, b) => distance(a) - distance(b)).slice(0, max)
}
