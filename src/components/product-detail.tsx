'use client'

import { useState } from 'react'
import { QuantityStepper } from '@/components/quantity-stepper'
import { formatMoneyArs } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getProductImageUrl } from '@/lib/publicUrl'
import type { StoreCategoryMeta } from '@/lib/store-catalog'
import { buildStoreWhatsAppUrl } from '@/lib/store-public-links'
import { useProductCart } from '@/lib/use-product-cart'
import type { ProductRow } from '@/types/catalog'

export function ProductDetail({
  product: p,
  category,
  kind,
  url,
}: {
  product: ProductRow
  category: StoreCategoryMeta
  /** «Aritos dorados» */
  kind: string
  url: string
}) {
  const cart = useProductCart(p, category)
  const [photo, setPhoto] = useState(0)
  const [askSize, setAskSize] = useState(false)
  const [shared, setShared] = useState('')

  const paths = collectProductImagePaths(p)
  const image = paths[photo] ? getProductImageUrl(paths[photo], 'detail') : null
  const price = formatMoneyArs(Number(p.price))

  async function share() {
    if (navigator.share) {
      // Rechaza también cuando la persona cierra el menú: no es un error.
      await navigator.share({ title: p.name, url }).catch(() => {})
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setShared('Enlace copiado')
    } catch {
      setShared('No se pudo copiar el enlace')
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 md:gap-12">
      <div className="min-w-0">
        <div className="aspect-square overflow-hidden rounded-2xl bg-tint">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={image}
              src={image}
              alt={`${p.name}, ${kind.toLocaleLowerCase('es-AR')} de acero quirúrgico`}
              width={720}
              height={720}
              fetchPriority="high"
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-muted">Sin foto</span>
          )}
        </div>
        {paths.length > 1 ? (
          <div className="scrollbar-none mt-3 flex gap-2 overflow-x-auto p-0.5" role="group" aria-label="Fotos">
            {paths.map((path, i) => (
              <button
                key={path}
                type="button"
                aria-label={`Ver foto ${i + 1}`}
                aria-pressed={i === photo}
                onClick={() => setPhoto(i)}
                className={`h-16 w-16 flex-none overflow-hidden rounded-lg border-2 bg-tint ${i === photo ? 'border-copper' : 'border-transparent'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={getProductImageUrl(path, 'thumb') ?? ''} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="min-w-0 md:py-4">
        <h1 className="text-balance font-display text-[2rem] font-semibold leading-[1.12] sm:text-[2.5rem]">
          {p.name}
        </h1>
        <p className="mt-2 text-muted">{kind} de acero quirúrgico</p>
        <p className="mt-4 text-[1.75rem] font-semibold leading-none tabular-nums">{price}</p>
        {p.description ? (
          <p className="mt-4 max-w-[60ch] whitespace-pre-line text-[1.0625rem] leading-relaxed">
            {p.description}
          </p>
        ) : null}

        {cart.sizes.length > 0 ? (
          <fieldset className="mt-6">
            <legend className="text-[0.9375rem] font-semibold">Talle</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {cart.sizes.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="chip min-w-12 justify-center tabular-nums"
                  aria-pressed={cart.selected?.id === v.id}
                  onClick={() => {
                    cart.chooseSize(v.id)
                    setAskSize(false)
                  }}
                >
                  {v.size_label}
                </button>
              ))}
            </div>
            <p role="alert" className="mt-2 text-[0.9375rem] text-[var(--danger)] empty:hidden">
              {askSize ? 'Elegí un talle para agregarlo.' : ''}
            </p>
          </fieldset>
        ) : null}

        <div className="mt-6 max-w-sm space-y-2.5">
          {cart.unavailable ? (
            <p className="text-muted">Sin stock por ahora. Escribinos y te avisamos si vuelve a entrar.</p>
          ) : cart.qty > 0 ? (
            <QuantityStepper name={p.name} qty={cart.qty} onAdd={cart.add} onRemove={cart.removeOne} />
          ) : (
            <button
              type="button"
              onClick={() => (cart.needsSize ? setAskSize(true) : cart.add())}
              className="btn btn-primary min-h-12 w-full text-base"
            >
              Agregar al carrito
            </button>
          )}
          <a
            href={buildStoreWhatsAppUrl(`Hola! Quiero consultar por ${p.name} (${price}): ${url}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-quiet w-full"
          >
            Consultar por WhatsApp
          </a>
        </div>
        <p className="mt-5 max-w-[46ch] text-[0.9375rem] leading-relaxed text-muted">
          Te confirmamos la disponibilidad y coordinamos la entrega por WhatsApp.
        </p>
        <p className="mt-1 flex items-center gap-3 text-[0.9375rem]">
          <button
            type="button"
            onClick={() => void share()}
            className="min-h-11 font-medium text-copper underline underline-offset-4"
          >
            Compartir
          </button>
          <span role="status" className="text-muted">
            {shared}
          </span>
        </p>
      </div>
    </div>
  )
}
