import { upperCategoryLabel } from '@/lib/format'
import type { ProductRow, ProductVariantRow } from '@/types/catalog'

/** Talles estándar de anillos en tienda (15–22). */
export const RING_STANDARD_SIZES = [15, 16, 17, 18, 19, 20, 21, 22] as const

export type RingStandardSize = (typeof RING_STANDARD_SIZES)[number]

export function isRingCategoryName(name: string): boolean {
  return upperCategoryLabel(name) === 'ANILLOS'
}

export function parseRingSizeLabel(label: string): number | null {
  const digits = label.replace(/\D/g, '')
  if (!digits) return null
  const n = Number.parseInt(digits, 10)
  return Number.isFinite(n) ? n : null
}

export function isRingStandardSize(n: number): n is RingStandardSize {
  return (RING_STANDARD_SIZES as readonly number[]).includes(n)
}

export function findVariantForRingSize(
  variants: ProductVariantRow[] | undefined,
  size: RingStandardSize,
): ProductVariantRow | undefined {
  return (variants ?? []).find((v) => parseRingSizeLabel(v.size_label) === size)
}

export type RingSinStockTalle =
  | { kind: 'missing'; size: RingStandardSize; sizeLabel: string }
  | { kind: 'out'; size: RingStandardSize; variant: ProductVariantRow }

/** Talles 15–22 que faltan en la ficha o están en cero (solo esos se muestran en Sin stock). */
export function getRingSinStockTalles(product: ProductRow): RingSinStockTalle[] {
  const out: RingSinStockTalle[] = []
  for (const size of RING_STANDARD_SIZES) {
    const sizeLabel = String(size)
    const variant = findVariantForRingSize(product.variants, size)
    if (!variant) {
      out.push({ kind: 'missing', size, sizeLabel })
    } else if (variant.stock_quantity <= 0) {
      out.push({ kind: 'out', size, variant })
    }
  }
  return out
}

export function ringProductHasSinStock(product: ProductRow): boolean {
  return getRingSinStockTalles(product).length > 0
}

export function countRingSinStockTalles(product: ProductRow): number {
  return getRingSinStockTalles(product).length
}

/** Clave estable para ajustes de talle aún no creado en BD. */
export function missingRingTalleDeltaKey(productId: string, sizeLabel: string): string {
  return `new:${productId}:${sizeLabel}`
}

export function parseMissingRingTalleDeltaKey(
  key: string,
): { productId: string; sizeLabel: string } | null {
  if (!key.startsWith('new:')) return null
  const parts = key.split(':')
  if (parts.length < 3) return null
  return { productId: parts[1]!, sizeLabel: parts.slice(2).join(':') }
}
