'use client'

import { useState } from 'react'
import { useCart } from '@/context/cart-context'
import { collectProductImagePaths } from '@/lib/product-images'
import type { StoreCategoryMeta } from '@/lib/store-catalog'
import type { ProductRow } from '@/types/catalog'

/** Talle elegido y cantidad en el carrito de un producto. */
export function useProductCart(p: ProductRow, category: StoreCategoryMeta) {
  const { lines, addLine, setQty } = useCart()
  const [chosenId, setChosenId] = useState<string | null>(null)

  const variants = p.variants ?? []
  const sizes = variants
    // Solo talles que se pueden entregar.
    .filter((v) => (v.active ?? true) && v.stock_quantity > 0)
    .sort((a, b) => a.size_label.localeCompare(b.size_label, 'es', { numeric: true }))
  const selected = sizes.find((v) => v.id === chosenId) ?? (sizes.length === 1 ? sizes[0]! : null)
  /** Agotado: sin talles con stock o, si no lleva talles, sin stock propio. */
  const unavailable = variants.length > 0 ? sizes.length === 0 : p.stock_quantity < 1
  /** El talle se elige a mano: uno por defecto termina en pedidos equivocados. */
  const needsSize = variants.length > 0 && !selected
  const variantId = selected?.id ?? null
  const qty = needsSize
    ? 0
    : (lines.find((l) => l.productId === p.id && (l.variantId ?? null) === variantId)?.quantity ?? 0)

  function add() {
    if (needsSize) return
    addLine({
      productId: p.id,
      variantId,
      variantLabel: selected?.size_label ?? null,
      name: selected ? `${p.name} — talle ${selected.size_label}` : p.name,
      unitPrice: Number(p.price),
      maxStock: selected ? selected.stock_quantity : p.stock_quantity,
      imagePath: collectProductImagePaths(p)[0] ?? null,
      categoryId: category.id,
      categoryName: category.name,
      categorySortOrder: category.sortOrder,
    })
  }

  return {
    sizes,
    selected,
    chooseSize: setChosenId,
    needsSize,
    unavailable,
    qty,
    add,
    removeOne: () => setQty(p.id, variantId, qty - 1),
  }
}
