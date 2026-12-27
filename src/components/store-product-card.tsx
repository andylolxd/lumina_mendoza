'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { QuantityStepper } from '@/components/quantity-stepper'
import { formatMoneyArs } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getProductImageUrl } from '@/lib/publicUrl'
import { productPath, type StoreCategoryMeta } from '@/lib/store-catalog'
import { useProductCart } from '@/lib/use-product-cart'
import type { ProductRow } from '@/types/catalog'

export function StoreProductCard({
  product: p,
  category,
}: {
  product: ProductRow
  category: StoreCategoryMeta
}) {
  const cart = useProductCart(p, category)
  const sizeRef = useRef<HTMLSelectElement>(null)
  const paths = collectProductImagePaths(p)
  const image = paths[0] ? getProductImageUrl(paths[0], 'card') : null

  return (
    <article className="flex h-full min-w-0 flex-col">
      {/* Sin prefetch: 24 tarjetas a la vista serían 24 pedidos de más. */}
      <Link href={productPath(p)} prefetch={false} className="group block">
        <span className="relative block aspect-square w-full overflow-hidden rounded-xl bg-tint">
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
        </span>
        <h3 className="mt-3 line-clamp-2 text-[0.9375rem] font-medium leading-snug text-ink underline-offset-4 group-hover:underline">
          {p.name}
        </h3>
      </Link>

      <div className="flex flex-1 flex-col">
        {p.description ? (
          <p className="mt-1 line-clamp-2 text-[0.8125rem] leading-snug text-muted">{p.description}</p>
        ) : null}
        <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
          {formatMoneyArs(Number(p.price))}
        </p>

        <div className="mt-auto space-y-2 pt-3">
          {cart.sizes.length > 0 ? (
            <select
              ref={sizeRef}
              aria-label={`Talle de ${p.name}`}
              className="field"
              value={cart.selected?.id ?? ''}
              onChange={(e) => cart.chooseSize(e.target.value)}
            >
              {cart.sizes.length > 1 ? (
                <option value="" disabled>
                  Elegí talle
                </option>
              ) : null}
              {cart.sizes.map((v) => (
                <option key={v.id} value={v.id}>
                  Talle {v.size_label}
                </option>
              ))}
            </select>
          ) : null}

          {cart.unavailable ? (
            <p className="flex min-h-11 items-center text-[0.9375rem] text-muted">Sin stock</p>
          ) : cart.qty > 0 ? (
            <QuantityStepper name={p.name} qty={cart.qty} onAdd={cart.add} onRemove={cart.removeOne} />
          ) : (
            <button
              type="button"
              onClick={() => (cart.needsSize ? sizeRef.current?.focus() : cart.add())}
              className="btn btn-quiet w-full"
            >
              Agregar
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
