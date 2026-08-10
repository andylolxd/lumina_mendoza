import type { SharedCartItem } from '@/app/api/carts/route'
import type { PedidoListRow } from '@/components/pedidos-panel'
import { formatDateTimeAr } from '@/lib/format'

export function cartTotalFromItems(items: unknown): number {
  if (!Array.isArray(items)) return 0
  let s = 0
  for (const raw of items) {
    const it = raw as Partial<SharedCartItem>
    if (typeof it.unit_price !== 'number' || typeof it.quantity !== 'number') continue
    s += it.unit_price * it.quantity
  }
  return s
}

export function mapSharedCartRows(
  carts: Array<{
    id: string
    items: unknown
    status: string | null
    created_at: string
    accepted_at: string | null
    accepted_by_email: string | null
    customer_whatsapp_e164?: string | null
    admin_note?: string | null
  }>,
): PedidoListRow[] {
  return carts.map((c) => {
    const items = c.items as unknown
    const lineCount = Array.isArray(items) ? items.length : 0
    const status = c.status as PedidoListRow['status']
    const wa = c.customer_whatsapp_e164
    const noteRaw = c.admin_note
    const adminNote =
      typeof noteRaw === 'string' && noteRaw.trim().length > 0 ? noteRaw.trim().slice(0, 500) : null
    return {
      id: c.id,
      status: status === 'accepted' || status === 'rejected' ? status : 'pending',
      created_at: c.created_at,
      created_at_label: formatDateTimeAr(c.created_at),
      accepted_at: c.accepted_at,
      accepted_at_label: c.accepted_at ? formatDateTimeAr(c.accepted_at) : null,
      accepted_by_email: c.accepted_by_email,
      customer_whatsapp_e164:
        typeof wa === 'string' && wa.replace(/\D/g, '').length > 0 ? wa.replace(/\D/g, '') : null,
      admin_note: adminNote,
      total: cartTotalFromItems(items),
      lineCount,
    }
  })
}
