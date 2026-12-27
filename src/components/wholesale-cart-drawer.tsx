'use client'

import { useMemo, useState } from 'react'
import { useWholesaleCart, type WholesaleCartLine } from '@/context/wholesale-cart-context'
import { agTheme, formatWholesalePrice, WHOLESALE_BRAND_NAME } from '@/lib/wholesale-brand'
import { appBaseUrl, getProductImageUrl } from '@/lib/publicUrl'
import { buildStoreWhatsAppUrl } from '@/lib/store-public-links'
import { formatWhatsAppDetailFromWholesaleLines } from '@/lib/whatsapp-cart-detail'
import type { SharedCartItem } from '@/app/api/carts/route'
import { upperCategoryLabel } from '@/lib/format'

type Props = {
  open: boolean
  onClose: () => void
}

export function WholesaleCartDrawer({ open, onClose }: Props) {
  const { lines, removeLine, setQty, subtotal, clear } = useWholesaleCart()
  const [sending, setSending] = useState(false)

  const groups = useMemo(() => {
    const map = new Map<string, WholesaleCartLine[]>()
    for (const l of lines) {
      const key = l.categoryName || 'Otros'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(l)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, 'es-AR'))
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
        category_name: l.categoryName,
        category_sort_order: 0,
      }))
      const res = await fetch('/api/carts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, channel: 'wholesale' }),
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

      const cartUrl = `${appBaseUrl()}/por-mayor/c/${js.id}`
      const detail = formatWhatsAppDetailFromWholesaleLines(confirmed)
      const msg = [
        `Quiero comprar por mayor en ${WHOLESALE_BRAND_NAME}:`,
        '',
        detail,
        '',
        `Total: ${formatWholesalePrice(total)}`,
        '',
        `Ver mi carrito: ${cartUrl}`,
        '',
        'Hola ¿Cómo estás? Acabo de realizar mi pedido por mayor por la página, quería saber cómo hacés con el tema de la entrega.',
      ].join('\n')

      clear()
      onClose()
      window.location.assign(buildStoreWhatsAppUrl(msg))
    } catch (e) {
      console.error(e)
      alert('No se pudo preparar WhatsApp. Revisá la configuración del sitio.')
    } finally {
      setSending(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex bg-black/45">
      <button
        type="button"
        className="min-h-0 min-w-0 flex-1 border-0 bg-transparent p-0"
        aria-label="Cerrar carrito"
        onMouseDown={() => onClose()}
      />
      <div className="flex h-full w-full max-w-md shrink-0 flex-col border-l border-neutral-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-neutral-900">Tu carrito — por mayor</h2>
          <button
            type="button"
            onClick={() => onClose()}
            className="wholesale-touch-target rounded-full px-2 text-neutral-500 hover:bg-neutral-100"
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {lines.length === 0 ? (
            <p className="text-sm text-neutral-500">Todavía no agregaste productos.</p>
          ) : (
            <div className="space-y-5">
              {groups.map(([catName, catLines]) => (
                <section key={catName}>
                  <h3 className="mb-2 border-b border-neutral-200 pb-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-700">
                    {upperCategoryLabel(catName)}
                  </h3>
                  <ul className="space-y-3">
                    {catLines.map((l) => {
                      const thumb = l.imagePath ? getProductImageUrl(l.imagePath, 'card') : null
                      return (
                        <li
                          key={l.productId}
                          className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-3"
                        >
                          <div className="flex gap-3">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt=""
                                className="h-16 w-16 shrink-0 rounded-lg border border-neutral-200 object-contain bg-neutral-50"
                              />
                            ) : (
                              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-[9px] text-neutral-400">
                                sin foto
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex justify-between gap-2">
                                <span className="text-sm font-medium leading-snug text-neutral-900">
                                  {l.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => removeLine(l.productId)}
                                  className="shrink-0 text-xs text-neutral-500 hover:text-neutral-900 hover:underline"
                                >
                                  Quitar
                                </button>
                              </div>
                              <div className="mt-2 flex items-center gap-2 text-sm">
                                <button
                                  type="button"
                                  className="h-8 w-8 rounded border border-neutral-300"
                                  onClick={() => setQty(l.productId, l.quantity - 1)}
                                >
                                  −
                                </button>
                                <span className="w-8 text-center">{l.quantity}</span>
                                <button
                                  type="button"
                                  className="h-8 w-8 rounded border border-neutral-300"
                                  onClick={() => setQty(l.productId, l.quantity + 1)}
                                >
                                  +
                                </button>
                                <span className="ml-auto font-medium text-neutral-900">
                                  {formatWholesalePrice(l.unitPrice * l.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-neutral-200 p-4 safe-bottom">
          <div className="mb-3 flex justify-between text-sm">
            <span className="text-neutral-500">Subtotal</span>
            <span className="font-semibold text-neutral-900">{formatWholesalePrice(subtotal)}</span>
          </div>
          <div className="flex flex-col gap-2 xs:flex-row">
            <button
              type="button"
              onClick={() => clear()}
              className={`${agTheme.btnFilter} flex-1`}
            >
              Vaciar
            </button>
            <button
              type="button"
              disabled={lines.length === 0 || sending}
              onClick={() => void handleComprar()}
              className={`${agTheme.btnApply} flex-[2] mt-0`}
            >
              {sending ? '…' : 'Comprar por WhatsApp'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
