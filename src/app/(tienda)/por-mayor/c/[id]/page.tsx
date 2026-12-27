import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/service'
import { getAdminEmailIfSession } from '@/lib/admin-optional'
import Link from 'next/link'
import { SharedCartAcceptedClientNotify } from '@/components/shared-cart-accepted-client-notify'
import { SharedCartAdminBar } from '@/components/shared-cart-admin-bar'
import { SharedCartView, type SharedCartProductVisual } from '@/components/shared-cart-view'
import type { SharedCartItem } from '@/app/api/carts/route'
import {
  WHOLESALE_BRAND_NAME,
} from '@/lib/wholesale-brand'
import { formatDateTimeAr } from '@/lib/format'
import {
  storeTiendaBackgroundLayerClassName,
  storeTiendaFullBackgroundStyle,
} from '@/lib/store-theme'

type CartStatus = 'pending' | 'accepted' | 'rejected'

function normalizeStatus(s: string | null | undefined): CartStatus {
  if (s === 'accepted' || s === 'rejected') return s
  return 'pending'
}

/** Pedidos de clientes: fuera de los buscadores. */
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function WholesaleSharedCartPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  let items: SharedCartItem[] = []
  let err = false
  let status: CartStatus = 'pending'
  let acceptedAt: string | null = null
  let acceptedBy: string | null = null
  let customerWhatsappE164: string | null = null
  let adminNote: string | null = null
  let channel: string = 'wholesale'

  try {
    const sb = createServiceClient()
    const { data, error } = await sb
      .from('shared_carts')
      .select(
        'items, expires_at, status, accepted_at, accepted_by_email, customer_whatsapp_e164, admin_note, channel',
      )
      .eq('id', id)
      .maybeSingle()
    if (error || !data) err = true
    else {
      channel = (data as { channel?: string }).channel ?? 'retail'
      if (channel !== 'wholesale') err = true
      else {
        if (Array.isArray(data.items)) items = data.items as SharedCartItem[]
        status = normalizeStatus((data as { status?: string }).status)
        acceptedAt = (data as { accepted_at?: string | null }).accepted_at ?? null
        acceptedBy = (data as { accepted_by_email?: string | null }).accepted_by_email ?? null
        customerWhatsappE164 =
          (data as { customer_whatsapp_e164?: string | null }).customer_whatsapp_e164?.replace(/\D/g, '') ?? null
        if (customerWhatsappE164 === '') customerWhatsappE164 = null
        const rawNote = (data as { admin_note?: string | null }).admin_note
        adminNote =
          typeof rawNote === 'string' && rawNote.trim().length > 0 ? rawNote.trim().slice(0, 500) : null
      }
    }
  } catch {
    err = true
  }

  const adminEmail = await getAdminEmailIfSession()
  const isAdmin = adminEmail != null
  /** Las props de componentes cliente viajan en el HTML: sin sesión admin no se pasan datos internos. */
  if (!isAdmin) {
    acceptedBy = null
    customerWhatsappE164 = null
    adminNote = null
  }
  const cartPublicPath = `/por-mayor/c/${id}`

  const productIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))]
  let productVisuals: SharedCartProductVisual[] = []
  if (!err && productIds.length > 0) {
    try {
      const sb = createServiceClient()
      const { data: prows } = await sb
        .from('wholesale_products')
        .select('id, name, sell_price, image_path')
        .in('id', productIds)
      for (const row of prows ?? []) {
        const path = row.image_path as string | null
        productVisuals.push({
          product_id: row.id,
          name: row.name,
          description: null,
          price: Number(row.sell_price),
          imagePaths: path ? [path] : [],
        })
      }
    } catch {
      productVisuals = []
    }
  }

  return (
    <div className="relative isolate min-h-screen text-zinc-100">
      <div
        className={storeTiendaBackgroundLayerClassName}
        style={storeTiendaFullBackgroundStyle}
        aria-hidden
      />
      <div className="relative z-10 px-4 py-10">
        <div className="mx-auto max-w-3xl">
          <p className="mb-4 text-center text-sm text-white">
            {WHOLESALE_BRAND_NAME} — carrito por mayor
          </p>
          {err ? (
            <p className="text-center text-zinc-400">No se encontró este carrito.</p>
          ) : (
            <>
              <div
                className={`mb-6 rounded-lg border px-3 py-2 text-center text-sm ${
                  status === 'pending'
                    ? 'border-amber-800/50 bg-amber-950/25 text-amber-100'
                    : status === 'accepted'
                      ? 'border-green-800/50 bg-green-950/20 text-green-100'
                      : 'border-zinc-700 bg-zinc-900/50 text-zinc-400'
                }`}
              >
                {status === 'pending'
                  ? 'Pedido mayorista pendiente: el local lo confirmará por WhatsApp.'
                  : status === 'accepted'
                    ? `Pedido aceptado${acceptedAt ? ` el ${formatDateTimeAr(acceptedAt)}` : ''}${acceptedBy ? ` · ${acceptedBy}` : ''}.`
                    : 'Este pedido fue rechazado o cancelado.'}
              </div>

              <SharedCartView
                cartId={id}
                initialItems={items}
                productVisuals={productVisuals}
                status={status}
                isAdmin={isAdmin}
                initialCustomerWhatsappE164={customerWhatsappE164}
                initialAdminNote={adminNote}
                priceFormat="wholesale"
                cartPublicPath={cartPublicPath}
                brandName={WHOLESALE_BRAND_NAME}
                adminPanelLabel="Por mayor"
                footerLinks={
                  <>
                    {isAdmin ? (
                      <Link
                        href="/admin/por-mayor"
                        className="text-sm font-medium text-zinc-100 underline decoration-zinc-400/80 underline-offset-2 hover:decoration-zinc-100"
                      >
                        Ir a Por mayor (admin)
                      </Link>
                    ) : null}
                    <Link
                      href="/por-mayor"
                      className="text-sm font-medium text-zinc-100 underline decoration-zinc-400/80 underline-offset-2 hover:decoration-zinc-100"
                    >
                      Volver al catálogo
                    </Link>
                  </>
                }
              />

              {isAdmin && status === 'accepted' ? (
                <SharedCartAcceptedClientNotify
                  cartId={id}
                  items={items}
                  initialCustomerWhatsappE164={customerWhatsappE164}
                  priceFormat="wholesale"
                  cartPublicPath={cartPublicPath}
                  brandName={WHOLESALE_BRAND_NAME}
                />
              ) : null}

              {isAdmin && status === 'pending' ? (
                <SharedCartAdminBar cartId={id} status={status} wholesale />
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
