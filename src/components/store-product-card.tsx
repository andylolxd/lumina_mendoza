'use client'

import { useRef, useState } from 'react'
import { useCart } from '@/context/cart-context'
import { formatMoneyArs } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getProductImageUrl } from '@/lib/publicUrl'
import type { ProductRow } from '@/types/catalog'

export type StoreCategoryMeta = { id: string; name: string; sortOrder: number }

export function StoreProductCard({
  product: p,
  category,
  onOpenPhotos,
}: {
  product: ProductRow
  category: StoreCategoryMeta
  onOpenPhotos: () => void
}) {
  const { lines, addLine, setQty } = useCart()
  const [chosenId, setChosenId] = useState<string | null>(null)

  const variants = p.variants ?? []
  const listed = variants.filter((v) => v.active ?? true)
  const hasVariants = variants.length > 0
  const selected = listed.find((v) => v.id === chosenId) ?? (listed.length === 1 ? listed[0]! : null)
  const unavailable = hasVariants && listed.length === 0
  /** El talle se elige a mano: uno por defecto termina en pedidos equivocados. */
  const needsSize = hasVariants && !selected
  const sizeRef = useRef<HTMLSelectElement>(null)
  const variantId = selected?.id ?? null

  const qty = needsSize ? 0 :
    lines.find((l) => l.productId === p.id && (l.variantId ?? null) === variantId)?.quantity ?? 0
  const paths = collectProductImagePaths(p)
  const image = paths[0] ? getProductImageUrl(paths[0], 'card') : null

  function add() {
    if (needsSize) {
      sizeRef.current?.focus()
      return
    }
    addLine({
      productId: p.id,
      variantId,
      variantLabel: selected?.size_label ?? null,
      name: selected ? `${p.name} — talle ${selected.size_label}` : p.name,
      unitPrice: Number(p.price),
      maxStock: selected ? selected.stock_quantity : p.stock_quantity,
      imagePath: paths[0] ?? null,
      categoryId: category.id,
      categoryName: category.name,
      categorySortOrder: category.sortOrder,
    })
  }

  return (
    <article className="flex h-full min-w-0 flex-col">
      <button
        type="button"
        onClick={onOpenPhotos}
        disabled={!image}
        aria-label={`Ver fotos de ${p.name}`}
        className="group relative block aspect-square w-full overflow-hidden rounded-xl bg-tint"
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={`${p.name}, ${category.name.toLocaleLowerCase('es-AR')}`}
            width={400}
            height={400}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-muted">Sin foto</span>
        )}
        {paths.length > 1 ? (
          <span className="absolute bottom-2 right-2 rounded-md bg-[#2b1714]/80 px-2 py-1 text-[0.8125rem] font-medium text-white">
            {paths.length} fotos
          </span>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 text-[0.9375rem] font-medium leading-snug text-ink">{p.name}</h3>
        {p.description ? (
          <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-snug text-muted">{p.description}</p>
        ) : null}
        <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
          {formatMoneyArs(Number(p.price))}
        </p>

        <div className="mt-auto space-y-2 pt-3">
          {hasVariants && !unavailable ? (
            <select
              ref={sizeRef}
              aria-label={`Talle de ${p.name}`}
              className="field"
              value={variantId ?? ''}
              onChange={(e) => setChosenId(e.target.value)}
            >
              {listed.length > 1 ? (
                <option value="" disabled>
                  Elegí talle
                </option>
              ) : null}
              {listed.map((v) => (
                <option key={v.id} value={v.id}>
                  Talle {v.size_label}
                </option>
              ))}
            </select>
          ) : null}

          {unavailable ? (
            <p className="flex min-h-11 items-center text-[0.9375rem] text-muted">No disponible</p>
          ) : qty > 0 ? (
            <div className="flex items-center justify-between rounded-[0.625rem] bg-primary text-on-primary">
              <button
                type="button"
                aria-label={`Quitar uno de ${p.name}`}
                onClick={() => setQty(p.id, variantId, qty - 1)}
                className="h-11 w-11 text-xl"
              >
                −
              </button>
              <span className="text-[0.9375rem] font-semibold tabular-nums" aria-live="polite">
                {qty}
              </span>
              <button
                type="button"
                aria-label={`Sumar uno de ${p.name}`}
                onClick={add}
                className="h-11 w-11 text-xl"
              >
                +
              </button>
            </div>
          ) : (
            <button type="button" onClick={add} className="btn btn-quiet w-full">
              Agregar
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
