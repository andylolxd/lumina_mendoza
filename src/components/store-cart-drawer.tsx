'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useCart, type CartLine } from '@/context/cart-context'
import { formatMoneyArs, sentenceLabel } from '@/lib/format'
import { appBaseUrl, getProductImageUrl } from '@/lib/publicUrl'
import { buildStoreWhatsAppUrl } from '@/lib/store-public-links'
import { formatWhatsAppDetailFromStoreLines } from '@/lib/whatsapp-cart-detail'
import type { SharedCartItem } from '@/app/api/carts/route'

type StoreCartDrawerProps = {
  open: boolean
  onClose: () => void
  /** Título del panel (ej. admin puede usar el mismo texto). */
  title?: string
}

export function StoreCartDrawer({ open, onClose, title = 'Tu carrito' }: StoreCartDrawerProps) {
  const { lines, removeLine, setQty, subtotal, clear } = useCart()
  const [sending, setSending] = useState(false)

  const cartLineGroups = useMemo(() => {
    const map = new Map<
      string,
      { categoryId: string; categoryName: string; categorySortOrder: number; lines: CartLine[] }
    >()
    for (const l of lines) {
      const key = l.categoryId
      const cur = map.get(key)
      if (!cur) {
        map.set(key, {
          categoryId: l.categoryId,
          categoryName: l.categoryName,
          categorySortOrder: l.categorySortOrder,
          lines: [l],
        })
      } else {
        cur.lines.push(l)
      }
    }
    return [...map.values()].sort(
      (a, b) =>
        a.categorySortOrder - b.categorySortOrder ||
        a.categoryName.localeCompare(b.categoryName, 'es'),
    )
  }, [lines])

  async function handleComprar() {
    if (lines.length === 0) return
    setSending(true)
    try {
      const items: SharedCartItem[] = lines.map((l) => ({
        product_id: l.productId,
        name: l.name,
        unit_price: l.unitPrice,
        quantity: l.quantity,
        category_id: l.categoryId,
        category_name: l.categoryName,
        category_sort_order: l.categorySortOrder,
        ...(l.variantId
          ? { variant_id: l.variantId, variant_label: l.variantLabel ?? undefined }
          : {}),
      }))
      const res = await fetch('/api/carts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
      const js = (await res.json()) as { id?: string; error?: string; items?: SharedCartItem[] }
      if (!res.ok || !js.id || !js.items) {
        alert(js.error ?? 'No se pudo guardar el carrito.')
        return
      }
      /** El servidor confirma nombre y precio vigentes (mismo orden que se enviaron). */
      const saved = js.items
      const confirmed = lines.map((l, i) => ({
        ...l,
        name: saved[i]?.name ?? l.name,
        unitPrice: saved[i]?.unit_price ?? l.unitPrice,
      }))
      const total = confirmed.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
      if (total !== subtotal) {
        alert('Algunos precios cambiaron. El pedido se armó con los precios actualizados.')
      }

      const base = appBaseUrl()
      const cartUrl = `${base}/c/${js.id}`
      const detail = formatWhatsAppDetailFromStoreLines(confirmed)
      const msg = [
        'Quiero comprar en Lumina Mendoza:',
        '',
        detail,
        '',
        `Total: ${formatMoneyArs(total)}`,
        '',
        `Ver mi carrito: ${cartUrl}`,
        '',
        'Hola ¿Cómo estas? Acabo de realizar mi pedido por la página, queria saber como haces con el tema de la entrega!',
      ].join('\n')

      const url = buildStoreWhatsAppUrl(msg)
      clear()
      onClose()
      window.location.assign(url)
    } catch (e) {
      console.error(e)
      alert('No se pudo preparar WhatsApp. Revisá la configuración del sitio.')
    } finally {
      setSending(false)
    }
  }

  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1f0f0c]/60">
      <div className="min-w-0 flex-1" aria-hidden onMouseDown={() => onClose()} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="carrito-titulo"
        className="flex h-full w-full max-w-md shrink-0 flex-col bg-page text-ink shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line py-2 pl-5 pr-2">
          <h2 id="carrito-titulo" className="font-display text-xl font-semibold">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={() => onClose()}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-xl hover:bg-tint"
            aria-label="Cerrar carrito"
          >
            ×
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="text-lg font-semibold">Tu carrito está vacío</p>
            <p className="mt-1 text-muted">Agregá productos del catálogo y los vas a ver acá.</p>
            <button type="button" onClick={() => onClose()} className="btn btn-primary mt-6">
              Seguir mirando
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-5">
              {cartLineGroups.map((group) => (
                <section key={group.categoryId} aria-label={group.categoryName}>
                  <h3 className="text-[0.875rem] font-semibold text-copper">
                    {sentenceLabel(group.categoryName)}
                  </h3>
                  <ul className="divide-y divide-line">
                    {group.lines.map((l) => {
                      const thumb = l.imagePath ? getProductImageUrl(l.imagePath, 'card') : null
                      return (
                        <li
                          key={`${l.productId}-${l.variantId ?? 'base'}`}
                          className="flex gap-3.5 py-3.5"
                        >
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-tint text-[0.8125rem] text-muted">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumb} alt="" className="h-full w-full object-contain" />
                            ) : (
                              'Sin foto'
                            )}
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                            <div className="flex justify-between gap-3">
                              <span className="text-[0.9375rem] font-medium leading-snug">{l.name}</span>
                              <span className="shrink-0 text-[0.9375rem] font-semibold tabular-nums">
                                {formatMoneyArs(l.unitPrice * l.quantity)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center rounded-lg border border-line-strong">
                                <button
                                  type="button"
                                  aria-label={`Quitar uno de ${l.name}`}
                                  className="h-10 w-10 text-lg"
                                  onClick={() => setQty(l.productId, l.variantId, l.quantity - 1)}
                                >
                                  −
                                </button>
                                <span className="min-w-7 text-center text-[0.9375rem] font-semibold tabular-nums">
                                  {l.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Sumar uno de ${l.name}`}
                                  className="h-10 w-10 text-lg"
                                  onClick={() => setQty(l.productId, l.variantId, l.quantity + 1)}
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                aria-label={`Quitar ${l.name} del carrito`}
                                onClick={() => removeLine(l.productId, l.variantId)}
                                className="min-h-10 px-1 text-[0.875rem] text-copper underline underline-offset-4"
                              >
                                Quitar
                              </button>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
            <div className="safe-bottom border-t border-line bg-surface px-5 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="text-2xl font-semibold tabular-nums">{formatMoneyArs(subtotal)}</span>
              </div>
              <button
                type="button"
                disabled={sending}
                onClick={() => void handleComprar()}
                className="btn btn-wa mt-3 min-h-12 w-full text-base"
              >
                {sending ? 'Preparando el pedido…' : 'Comprar por WhatsApp'}
              </button>
              <button
                type="button"
                onClick={() => clear()}
                className="min-h-11 w-full text-[0.875rem] text-muted underline underline-offset-4"
              >
                Vaciar carrito
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
