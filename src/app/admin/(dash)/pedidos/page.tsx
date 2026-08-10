import { PedidosPanel, type PedidoListRow } from '@/components/pedidos-panel'
import { mapSharedCartRows } from '@/lib/pedidos-map'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/admin'

export default async function PedidosPage() {
  await requireAdmin()
  const supabase = await createClient()
  const { data: carts, error } = await supabase
    .from('shared_carts')
    .select(
      'id, items, status, created_at, accepted_at, accepted_by_email, customer_whatsapp_e164, admin_note',
    )
    .eq('channel', 'retail')
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    return (
      <div>
        <h1 className="text-xl font-semibold text-rose-100">Pedidos</h1>
        <p className="mt-2 text-sm text-red-400">No se pudieron cargar los pedidos. ¿Corriste la migración 008 en Supabase?</p>
      </div>
    )
  }

  const rows: PedidoListRow[] = mapSharedCartRows(carts ?? [])

  return (
    <div>
      <h1 className="text-xl font-semibold text-rose-100">Pedidos</h1>
      <p className="mt-1 text-sm text-zinc-500">Tienda retail Lumina Mendoza</p>
      <div className="mt-6">
        <PedidosPanel initialRows={rows} />
      </div>
    </div>
  )
}
