import { formatMoneyArs, sentenceLabel } from '@/lib/format'
import { isCategoryHiddenOnStorefront } from '@/lib/store-hidden-categories'
import type { CategoryRow } from '@/types/catalog'

export function normalizeText(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

export function slugify(s: string): string {
  return normalizeText(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function categoryPath(slug: string): string {
  return `/?cat=${encodeURIComponent(slug)}`
}

/** Título de la categoría para buscadores y encabezado. */
export function categoryHeadline(name: string): string {
  if (/^ellos?$/.test(normalizeText(name))) return 'Accesorios de acero para hombre'
  return `${sentenceLabel(name)} de acero quirúrgico`
}

export type StoreCategorySummary = {
  slug: string
  name: string
  headline: string
  count: number
  minPrice: number
  maxPrice: number
}

/** Categorías visibles con al menos un producto activo. */
export function summarizeCategories(rows: CategoryRow[]): StoreCategorySummary[] {
  return rows.flatMap((c) => {
    if (isCategoryHiddenOnStorefront(c.name)) return []
    const prices = (c.subcategories ?? [])
      .flatMap((s) => [
        ...(s.products ?? []),
        ...(s.subsubcategorias ?? []).flatMap((ss) => ss.products ?? []),
      ])
      .filter((p) => p.active)
      .map((p) => Number(p.price))
    if (prices.length === 0) return []
    return [
      {
        slug: slugify(c.name),
        name: sentenceLabel(c.name),
        headline: categoryHeadline(c.name),
        count: prices.length,
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
      },
    ]
  })
}

export function categoryDescription(c: StoreCategorySummary): string {
  const count = c.count === 1 ? '1 modelo' : `${c.count} modelos`
  return `${c.headline} en Mendoza: ${count} desde ${formatMoneyArs(c.minPrice)}. Mirá las fotos, elegí y hacé tu pedido por WhatsApp.`
}
