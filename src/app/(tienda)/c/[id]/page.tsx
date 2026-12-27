import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/service'
import { getAdminEmailIfSession } from '@/lib/admin-optional'
import Link from 'next/link'
import { SharedCartAcceptedClientNotify } from '@/components/shared-cart-accepted-client-notify'
import { SharedCartAdminBar } from '@/components/shared-cart-admin-bar'
import { SharedCartView, type SharedCartProductVisual } from '@/components/shared-cart-view'
import type { SharedCartItem } from '@/app/api/carts/route'
import { collectProductImagePaths } from '@/lib/product-images'
import { formatDateTimeAr } from '@/lib/format'

type CartStatus = 'pending' | 'accepted' | 'rejected'

function normalizeStatus(s: string | null | undefined): CartStatus {
  if (s === 'accepted' || s === 'rejected') return s
  return 'pending'
}

/** Pedidos de clientes: fuera de los buscadores. */
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function SharedCartPage({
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

  try {
    const sb = createServiceClient()
    const { data, error } = await sb
      .from('shared_carts')
      .select(
        'items, expires_at, status, accepted_at, accepted_by_email, customer_whatsapp_e164, admin_note',
      )
      .eq('id', id)
      .maybeSingle()
    if (error || !data) err = true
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

  const productIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))]
  let productVisuals: SharedCartProductVisual[] = []
  if (!err && productIds.length > 0) {
    try {
      const sb = createServiceClient()
      const { data: prows } = await sb
        .from('products')
        .select('id,name,description,price,image_path,image_gallery')
        .in('id', productIds)
      for (const row of prows ?? []) {
        productVisuals.push({
          product_id: row.id,
          name: row.name,
          description: row.description,
          price: Number(row.price),
          imagePaths: collectProductImagePaths({
            image_path: row.image_path,
            image_gallery: row.image_gallery,
          }),
        })
      }
    } catch {
      productVisuals = []
    }
  }

  return (
    <div className="tienda min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-[51rem] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="font-display text-[1.375rem] font-semibold leading-none sm:text-2xl">
            Lumina Mendoza
          </Link>
          <Link
            href="/"
            className="flex min-h-11 items-center text-[0.9375rem] font-medium underline-offset-4 hover:underline"
          >
            Ver catálogo
          </Link>
        </div>
      </header>
      <main className="px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        <div className="mx-auto max-w-3xl">
          {err ? (
            <div className="py-16 text-center">
              <h1 className="font-display text-3xl font-semibold">No encontramos este pedido</h1>
              <p className="mt-2 text-muted">Revisá que el enlace esté completo.</p>
              <Link href="/" className="btn btn-primary mt-6">
                Ir al catálogo
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
                {status === 'pending'
                  ? 'Pedido pendiente'
                  : status === 'accepted'
                    ? 'Pedido confirmado'
                    : 'Pedido cancelado'}
              </h1>
              <p className="mb-7 mt-2 text-[1.0625rem] text-muted">
                {status === 'pending'
                  ? 'Te confirmamos la disponibilidad por WhatsApp.'
                  : status === 'accepted'
                    ? `Venta aceptada${acceptedAt ? ` el ${formatDateTimeAr(acceptedAt)}` : ''}${acceptedBy ? ` · ${acceptedBy}` : ''}.`
                    : 'Este pedido fue rechazado o cancelado.'}
              </p>

              <SharedCartView
                cartId={id}
                initialItems={items}
                productVisuals={productVisuals}
                status={status}
                isAdmin={isAdmin}
                initialCustomerWhatsappE164={customerWhatsappE164}
                initialAdminNote={adminNote}
                footerLinks={
                  <>
                    {isAdmin ? (
                      <Link
                        href="/admin/pedidos"
                        className="flex min-h-11 items-center font-medium text-copper underline underline-offset-4"
                      >
                        Ir a Pedidos (panel)
                      </Link>
                    ) : null}
                    <Link
                      href="/"
                      className="flex min-h-11 items-center font-medium text-copper underline underline-offset-4"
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
                />
              ) : null}

              {isAdmin && status === 'pending' ? <SharedCartAdminBar cartId={id} status={status} /> : null}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
