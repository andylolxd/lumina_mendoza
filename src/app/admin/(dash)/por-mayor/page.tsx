import { PorMayorPanel } from '@/components/por-mayor-panel'
import { PedidosPanel } from '@/components/pedidos-panel'
import { fetchWholesaleCategorySummaries } from '@/lib/fetch-wholesale'
import { mapSharedCartRows } from '@/lib/pedidos-map'
import { requireAdmin } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import Link from 'next/link'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function PorMayorPage() {
  await requireAdmin()
  let categories: Awaited<ReturnType<typeof fetchWholesaleCategorySummaries>> = []
  let loadError: string | null = null
  let pedidosError: string | null = null
  let pedidoRows: ReturnType<typeof mapSharedCartRows> = []

  try {
    const svc = createServiceRoleClient()
    categories = await fetchWholesaleCategorySummaries(svc, { includeInactive: true })
  } catch (e) {
    loadError = e instanceof Error ? e.message : 'Error al cargar'
  }

  try {
    const supabase = await createClient()
    const { data: carts, error } = await supabase
      .from('shared_carts')
      .select(
        'id, items, status, created_at, accepted_at, accepted_by_email, customer_whatsapp_e164, admin_note',
      )
      .eq('channel', 'wholesale')
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw error
    pedidoRows = mapSharedCartRows(carts ?? [])
  } catch (e) {
    pedidosError = e instanceof Error ? e.message : 'No se pudieron cargar pedidos mayoristas'
  }

  const totalProducts = categories.reduce((s, c) => s + c.count, 0)

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-rose-100">Por mayor</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Catálogo Andy Garcia — pedidos mayoristas y importación Bling.
          </p>
        </div>
        <Link
          href="/por-mayor"
          target="_blank"
          className="rounded-xl border border-zinc-600 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
        >
          Ver vitrina pública
        </Link>
      </div>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-rose-200/90">
          Pedidos mayoristas
        </h2>
        {pedidosError ? (
          <p className="text-sm text-red-400" role="alert">
            {pedidosError.includes('channel')
              ? 'Aplicá la migración 024_wholesale_carts_and_margin.sql en Supabase.'
              : pedidosError}
          </p>
        ) : (
          <PedidosPanel
            initialRows={pedidoRows}
            cartPathPrefix="/por-mayor/c"
            emptyMessage="No hay pedidos mayoristas pendientes."
          />
        )}
      </section>

      <section className="space-y-4 border-t border-zinc-800/80 pt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-rose-200/90">Catálogo</h2>
        {loadError ? (
          <p className="text-sm text-red-400" role="alert">
            {loadError.includes('wholesale_products')
              ? 'Ejecutá la migración 022_wholesale_products.sql en Supabase.'
              : loadError}
          </p>
        ) : (
          <PorMayorPanel categories={categories} totalProducts={totalProducts} />
        )}
      </section>
    </div>
  )
}
