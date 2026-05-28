'use client'

import { formatMoneyArs } from '@/lib/format'
import type { SoldProductGroup } from '@/lib/aggregate-sold-products'
import { getProductImageUrl } from '@/lib/publicUrl'
import { ProductImageLightbox, type ProductLightboxPayload } from '@/components/product-image-lightbox'
import { useState } from 'react'

function SoldProductsList({ groups }: { groups: SoldProductGroup[] }) {
  const [lightbox, setLightbox] = useState<ProductLightboxPayload | null>(null)

  if (groups.length === 0) {
    return <p className="py-4 text-center text-sm text-zinc-500">No hay productos en este filtro.</p>
  }

  return (
    <>
      <ProductImageLightbox
        open={lightbox != null}
        payload={lightbox}
        onClose={() => setLightbox(null)}
        portalToBody
        allowDownload
      />
      <ul className="grid list-none gap-4 sm:grid-cols-2">
        {groups.map((g) => {
          const thumb = g.imagePaths[0] ? getProductImageUrl(g.imagePaths[0], 'card') : null
          return (
            <li key={g.productId} className="list-none">
              <article className="overflow-hidden rounded-xl border border-violet-800/40 bg-zinc-950/50 shadow-md ring-1 ring-violet-900/30">
                <div className="flex gap-3 p-3">
                  {thumb ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({
                          id: g.productId,
                          name: g.name,
                          description: null,
                          price: g.totalMoney / Math.max(1, g.totalUnits),
                          imagePaths: g.imagePaths,
                        })
                      }
                      className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-zinc-800 ring-zinc-600 transition hover:ring-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                      aria-label={`Ver fotos de ${g.name}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumb}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain"
                      />
                      {g.imagePaths.length > 1 ? (
                        <span className="absolute bottom-1 right-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-zinc-200">
                          +{g.imagePaths.length - 1}
                        </span>
                      ) : null}
                    </button>
                  ) : (
                    <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-[10px] text-zinc-500">
                      sin foto
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold leading-snug text-zinc-100">{g.name}</h3>
                    <p className="mt-1 text-xs text-violet-200/90">
                      {g.totalUnits} u. vendida{g.totalUnits === 1 ? '' : 's'} ·{' '}
                      <span className="font-semibold">{formatMoneyArs(g.totalMoney)}</span>
                    </p>
                    {g.sizes.length > 0 ? (
                      <ul className="mt-2 space-y-1 rounded-lg border border-zinc-800/80 bg-zinc-900/60 p-2 text-xs">
                        {g.sizes.map((sz) => (
                          <li key={sz.label} className="flex justify-between gap-2 text-zinc-300">
                            <span>
                              Talle <span className="font-medium text-rose-100">{sz.label}</span>
                            </span>
                            <span className="shrink-0 tabular-nums font-semibold text-white">×{sz.units}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-zinc-400">
                        Cantidad:{' '}
                        <span className="font-semibold tabular-nums text-zinc-100">{g.totalUnits}</span>
                      </p>
                    )}
                  </div>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function StockSalesSoldProductsPanel({
  groups,
  subtitle,
  disabled,
}: {
  groups: SoldProductGroup[]
  subtitle: string
  disabled: boolean
}) {
  const totalUnits = groups.reduce((s, g) => s + g.totalUnits, 0)
  const totalMoney = groups.reduce((s, g) => s + g.totalMoney, 0)

  if (disabled) {
    return (
      <div className="border-t border-zinc-800 pt-4">
        <div className="rounded-lg border border-violet-600/50 bg-violet-950/40 px-3 py-2.5 text-sm font-semibold text-violet-50 opacity-40">
          Ver productos vendidos (para reponer)
        </div>
        <p className="mt-2 text-center text-[11px] text-zinc-500">
          No hay productos en el filtro actual.
        </p>
      </div>
    )
  }

  return (
    <details className="group/sold overflow-visible border-t border-zinc-800 pt-4 open:pb-1">
      <summary className="catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-violet-600/50 bg-violet-950/40 px-3 py-2.5 text-sm font-semibold text-violet-50 transition hover:bg-violet-900/50">
        <span>Ver productos vendidos (para reponer)</span>
        <svg
          className="h-4 w-4 shrink-0 text-violet-300/80 transition-transform duration-200 group-open/sold:rotate-180"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" />
        </svg>
      </summary>
      <div className="mt-3 space-y-3 overflow-visible">
        <p className="text-xs text-white">{subtitle}</p>
        <p className="text-sm text-zinc-200">
          <span className="font-semibold text-violet-200">{totalUnits}</span> unidades ·{' '}
          <span className="font-semibold text-violet-200">{formatMoneyArs(totalMoney)}</span>
        </p>
        <p className="text-[11px] text-white">
          Fotos, cantidades y talles según el filtro actual. Ideal para reponer en feria.
        </p>
        <SoldProductsList groups={groups} />
      </div>
    </details>
  )
}
