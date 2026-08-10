import { NextResponse } from 'next/server'
import { getAdminEmailFromRequest } from '@/lib/assert-admin-request'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import { discoverAllBlingProducts } from '@/lib/bling-import'
import { runBlingWholesaleImport } from '@/lib/wholesale-import-runner'

export const maxDuration = 300

/** Importación por lotes desde el panel admin (evita timeout en una sola request). */
export async function POST(request: Request) {
  const admin = await getAdminEmailFromRequest()
  if (!admin) return NextResponse.json({ error: 'no_autorizado' }, { status: 403 })

  let body: {
    phase?: 'discover' | 'import'
    margin?: number
    offset?: number
    catalog?: Awaited<ReturnType<typeof discoverAllBlingProducts>>
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const margin = Number(body.margin ?? 1.6)
  if (!Number.isFinite(margin) || margin <= 0) {
    return NextResponse.json({ error: 'Margen inválido' }, { status: 400 })
  }

  if (body.phase === 'discover') {
    const catalog = await discoverAllBlingProducts()
    return NextResponse.json({ catalog, total: catalog.length })
  }

  const svc = createServiceRoleClient()
  const items = body.catalog ?? []

  if (items.length === 0) {
    return NextResponse.json({ error: 'Sin catálogo — ejecutá discover primero' }, { status: 400 })
  }

  const batchSize = 8
  const offset = Math.max(0, Number(body.offset ?? 0) || 0)
  const batch = items.slice(offset, offset + batchSize)
  const result = await runBlingWholesaleImport(svc, { margin, items: batch })
  const nextOffset = offset + batch.length

  return NextResponse.json({
    ...result,
    batchSize: batch.length,
    offset,
    nextOffset,
    done: nextOffset >= items.length,
    total: items.length,
  })
}
