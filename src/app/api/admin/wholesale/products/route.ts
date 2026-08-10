import { NextResponse } from 'next/server'
import { getAdminEmailFromRequest } from '@/lib/assert-admin-request'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import {
  fetchWholesaleCategorySummaries,
  fetchWholesaleProductsPage,
} from '@/lib/fetch-wholesale'

export async function GET(request: Request) {
  const admin = await getAdminEmailFromRequest()
  if (!admin) return NextResponse.json({ error: 'no_autorizado' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const summary = searchParams.get('summary') === '1'
  const supabase = createServiceRoleClient()

  try {
    if (summary) {
      const categories = await fetchWholesaleCategorySummaries(supabase, { includeInactive: true })
      const total = categories.reduce((s, c) => s + c.count, 0)
      return NextResponse.json({ categories, total })
    }

    const categoryName = searchParams.get('category') ?? undefined
    const search = searchParams.get('q') ?? undefined
    const offset = Number(searchParams.get('offset') ?? 0)
    const limit = Number(searchParams.get('limit') ?? 20)

    const result = await fetchWholesaleProductsPage(supabase, {
      categoryName,
      search,
      offset: Number.isFinite(offset) ? offset : 0,
      limit: Number.isFinite(limit) ? limit : 20,
      includeInactive: true,
    })

    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Error al cargar' },
      { status: 500 },
    )
  }
}
