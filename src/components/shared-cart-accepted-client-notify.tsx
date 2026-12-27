'use client'

import type { SharedCartItem } from '@/app/api/carts/route'
import { formatMoneyArs } from '@/lib/format'
import { formatWholesalePrice } from '@/lib/wholesale-brand'
import { formatSharedCartWhatsAppDetail } from '@/lib/whatsapp-cart-detail'
import { appBaseUrl } from '@/lib/publicUrl'
import { combineWhatsAppParts, splitStoredWhatsApp } from '@/lib/whatsapp-cart-parts'
import { useEffect, useMemo, useState } from 'react'

export function SharedCartAcceptedClientNotify({
  cartId,
  items,
  initialCustomerWhatsappE164,
  priceFormat = 'retail',
  cartPublicPath,
  brandName = 'Lumina Mendoza',
}: {
  cartId: string
  items: SharedCartItem[]
  initialCustomerWhatsappE164: string | null
  priceFormat?: 'retail' | 'wholesale'
  cartPublicPath?: string
  brandName?: string
}) {
  const formatPrice = priceFormat === 'wholesale' ? formatWholesalePrice : formatMoneyArs
  const initialSplit = useMemo(
    () => splitStoredWhatsApp(initialCustomerWhatsappE164),
    [initialCustomerWhatsappE164],
  )
  const [country, setCountry] = useState(initialSplit.country)
  const [local, setLocal] = useState(initialSplit.local)

  useEffect(() => {
    const s = splitStoredWhatsApp(initialCustomerWhatsappE164)
    setCountry(s.country)
    setLocal(s.local)
  }, [initialCustomerWhatsappE164])

  const subtotal = useMemo(
    () => items.reduce((s, it) => s + Number(it.unit_price) * it.quantity, 0),
    [items],
  )

  function buildAcceptedMessage(): string {
    const base = appBaseUrl().replace(/\/$/, '')
    const link = cartPublicPath
      ? `${base}${cartPublicPath.startsWith('/') ? cartPublicPath : `/${cartPublicPath}`}`
      : `${base}/c/${cartId}`
    const detail = formatSharedCartWhatsAppDetail(items)
    return [
      `¡Hola! *${brandName}* te confirma que *aceptamos tu pedido* y ya está registrado.`,
      '',
      detail,
      '',
      `*Total:* ${formatPrice(subtotal)}`,
      '',
      `Podés revisar el detalle y las fotos acá:`,
      link,
      '',
      '_Gracias por tu compra._',
    ].join('\n')
  }

  function openWhatsAppAccepted() {
    const full = combineWhatsAppParts(country, local)
    if (full.replace(/\D/g, '').length < 8) {
      alert('Completá el código de país y el número del cliente (mínimo 8 dígitos en total).')
      return
    }
    const digits = full.replace(/\D/g, '')
    window.open(
      `https://wa.me/${digits}?text=${encodeURIComponent(buildAcceptedMessage())}`,
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <div className="mt-8 rounded-xl border border-line bg-surface p-4">
      <h3 className="text-sm font-semibold text-ink">Avisar al cliente por WhatsApp</h3>
      <p className="mt-1 text-[0.8125rem] text-ink">
        Enviá la confirmación de venta aceptada con el detalle y el enlace al pedido.
      </p>
      <div className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:w-28">
          <label htmlFor="wa-acc-country" className="block text-[0.8125rem] font-medium text-muted">
            Código país
          </label>
          <input
            id="wa-acc-country"
            name="waAcceptedCountry"
            type="text"
            inputMode="numeric"
            autoComplete="tel-country-code"
            placeholder="549"
            value={country}
            onChange={(e) => setCountry(e.target.value.replace(/\D/g, ''))}
            className="field mt-1 text-center tabular-nums"
          />
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor="wa-acc-local" className="block text-[0.8125rem] font-medium text-muted">
            Número (sin código país)
          </label>
          <input
            id="wa-acc-local"
            name="waAcceptedLocal"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="2615000000"
            value={local}
            onChange={(e) => setLocal(e.target.value)}
            className="field mt-1"
          />
        </div>
      </div>
      <button
        type="button"
        onClick={openWhatsAppAccepted}
        className="btn btn-wa mt-4"
      >
        Abrir WhatsApp — pedido aceptado
      </button>
    </div>
  )
}
