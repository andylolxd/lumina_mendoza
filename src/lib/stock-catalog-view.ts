import { formatCatalogPath } from '@/lib/catalog-tree'
import {
  countRingSinStockTalles,
  getRingSinStockTalles,
  isRingCategoryName,
  ringProductHasSinStock,
} from '@/lib/ring-stock'
import type {
  CategoryRow,
  ProductRow,
  ProductVariantRow,
  SubcategoryRow,
  SubsubcategoriaRow,
} from '@/types/catalog'

export function sortByOrder<T extends { sort_order: number }>(arr: T[] | null | undefined): T[] {
  return [...(arr ?? [])].sort((a, b) => a.sort_order - b.sort_order)
}

export type CategoryView = Omit<CategoryRow, 'subcategories'> & {
  subcategories: SubcategoryRow[]
}

/** Árbol completo para edición de stock (activos e inactivos). */
/** Árbol como la tienda pública: solo productos activos, sin ramas vacías. */
export function sortCatalogStorefrontActive(categories: CategoryRow[]): CategoryView[] {
  return sortByOrder(categories)
    .map((c) => ({
      ...c,
      subcategories: sortByOrder(c.subcategories ?? [])
        .map((s) => ({
          ...s,
          products: sortByOrder((s.products ?? []).filter((p) => p.active)),
          subsubcategorias: sortByOrder(s.subsubcategorias ?? [])
            .map((ss) => ({
              ...ss,
              products: sortByOrder((ss.products ?? []).filter((p) => p.active)),
            }))
            .filter((ss) => ss.products.length > 0),
        }))
        .filter((s) => s.products.length > 0 || (s.subsubcategorias?.length ?? 0) > 0),
    }))
    .filter((c) => c.subcategories.length > 0)
}

/** Productos activos que nunca figuraron en una venta en persona. */
export function filterNeverSoldCatalog(
  categories: CategoryView[],
  soldProductIds: Set<string>,
): CategoryView[] {
  return filterCatalogByStock(categories, (p) => !soldProductIds.has(p.id))
}

export function sortCatalogStockAdminView(categories: CategoryRow[]): CategoryView[] {
  return sortByOrder(categories)
    .map((c) => ({
      ...c,
      subcategories: sortByOrder(c.subcategories ?? [])
        .map((s) => ({
          ...s,
          products: sortByOrder(s.products ?? []),
          subsubcategorias: sortByOrder(s.subsubcategorias ?? [])
            .map((ss) => ({
              ...ss,
              products: sortByOrder(ss.products ?? []),
            }))
            .filter((ss) => ss.products.length > 0),
        }))
        .filter((s) => s.products.length > 0 || s.subsubcategorias.length > 0),
    }))
    .filter((c) => c.subcategories.length > 0)
}

export function countProductsInSub(node: SubcategoryRow): number {
  const direct = node.products?.length ?? 0
  const inSs =
    node.subsubcategorias?.reduce((n, ss) => n + (ss.products?.length ?? 0), 0) ?? 0
  return direct + inSs
}

export function countProductsInCategoryView(cats: CategoryView[]): number {
  let n = 0
  for (const c of cats) {
    for (const s of c.subcategories) {
      n += countProductsInSub(s)
    }
  }
  return n
}

export function hasProductVariants(p: ProductRow): boolean {
  return (p.variants?.length ?? 0) > 0
}

/** Talles u otras variantes con stock en cero o menos (no anillos estándar). */
export function getOutOfStockVariants(p: ProductRow): ProductVariantRow[] {
  return (p.variants ?? []).filter((v) => v.stock_quantity <= 0)
}

/** ¿Aparece en el panel Sin stock? */
export function isProductSinStock(p: ProductRow, categoryName: string): boolean {
  if (isRingCategoryName(categoryName)) {
    return ringProductHasSinStock(p)
  }
  if (hasProductVariants(p)) {
    return getOutOfStockVariants(p).length > 0
  }
  return p.stock_quantity <= 0
}

/** Filtra el árbol de stock admin. */
export function filterCatalogByStock(
  categories: CategoryView[],
  predicate: (product: ProductRow, categoryName: string) => boolean,
): CategoryView[] {
  return categories
    .map((c) => ({
      ...c,
      subcategories: c.subcategories
        .map((s) => ({
          ...s,
          products: s.products.filter((p) => predicate(p, c.name)),
          subsubcategorias: (s.subsubcategorias ?? [])
            .map((ss) => ({
              ...ss,
              products: ss.products.filter((p) => predicate(p, c.name)),
            }))
            .filter((ss) => ss.products.length > 0),
        }))
        .filter((s) => s.products.length > 0 || (s.subsubcategorias?.length ?? 0) > 0),
    }))
    .filter((c) => c.subcategories.length > 0)
}

export function filterCatalogOutOfStock(categories: CategoryView[]): CategoryView[] {
  return filterCatalogByStock(categories, isProductSinStock)
}

function productMatchesStockSearch(
  p: ProductRow,
  pathLabel: string,
  q: string,
  categoryName: string,
): boolean {
  const s = q.trim().toLowerCase()
  if (!s) return true
  if (p.name.toLowerCase().includes(s)) return true
  if (pathLabel.toLowerCase().includes(s)) return true
  if (isRingCategoryName(categoryName)) {
    for (const t of getRingSinStockTalles(p)) {
      const label = t.kind === 'missing' ? t.sizeLabel : String(t.size)
      if (label.includes(s)) return true
    }
  }
  return false
}

/** Buscador por nombre, rubro o talle (en Sin stock de anillos). */
export function filterStockTreeBySearch(categories: CategoryView[], query: string): CategoryView[] {
  const q = query.trim()
  if (!q) return categories
  const out: CategoryView[] = []
  for (const c of categories) {
    const subs: SubcategoryRow[] = []
    for (const sub of c.subcategories) {
      const pathDirect = formatCatalogPath([c.name, sub.name, null])
      const direct = sub.products.filter((p) =>
        productMatchesStockSearch(p, pathDirect, q, c.name),
      )
      const ssOut: SubsubcategoriaRow[] = []
      for (const ss of sub.subsubcategorias ?? []) {
        const pathSs = formatCatalogPath([c.name, sub.name, ss.name])
        const prods = ss.products.filter((p) => productMatchesStockSearch(p, pathSs, q, c.name))
        if (prods.length > 0) ssOut.push({ ...ss, products: prods })
      }
      if (direct.length > 0 || ssOut.length > 0) {
        subs.push({ ...sub, products: direct, subsubcategorias: ssOut })
      }
    }
    if (subs.length > 0) out.push({ ...c, subcategories: subs })
  }
  return out
}

/** Unidades sin stock para el contador del panel. */
export function countSinStockEntries(categories: CategoryView[]): number {
  let n = 0
  for (const c of categories) {
    for (const s of c.subcategories) {
      for (const p of s.products) {
        if (isRingCategoryName(c.name)) n += countRingSinStockTalles(p)
        else if (hasProductVariants(p)) n += getOutOfStockVariants(p).length
        else if (p.stock_quantity <= 0) n += 1
      }
      for (const ss of s.subsubcategorias ?? []) {
        for (const p of ss.products) {
          if (isRingCategoryName(c.name)) n += countRingSinStockTalles(p)
          else if (hasProductVariants(p)) n += getOutOfStockVariants(p).length
          else if (p.stock_quantity <= 0) n += 1
        }
      }
    }
  }
  return n
}
