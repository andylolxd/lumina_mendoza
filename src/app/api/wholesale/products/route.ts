import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  fetchWholesaleCategorySummaries,
  fetchPublicWholesaleProductsPage,
} from '@/lib/fetch-wholesale'
import { resolveCategoryDbNames } from '@/lib/wholesale-categories'
import type { WholesaleSort } from '@/lib/wholesale-tags'

function parseNum(v: string | null): number | undefined {
  if (v == null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const summary = searchParams.get('summary') === '1'
  const supabase = await createClient()

  try {
    if (summary) {
      const categories = await fetchWholesaleCategorySummaries(supabase)
      const total = categories.reduce((s, c) => s + c.count, 0)
      return NextResponse.json({ categories, total })
    }

    const catSlug = searchParams.get('cat') ?? undefined
    const categoryNames =
      catSlug && catSlug !== 'productos' && catSlug !== 'todos'
        ? (resolveCategoryDbNames(catSlug) ?? undefined)
        : undefined
    const search = searchParams.get('q') ?? undefined
    const color = searchParams.get('color') ?? undefined
    const material = searchParams.get('material') ?? undefined
    const sort = (searchParams.get('sort') as WholesaleSort | null) ?? undefined
    const offset = Number(searchParams.get('offset') ?? 0)
    const limit = Number(searchParams.get('limit') ?? 12)
    const priceMin = parseNum(searchParams.get('min'))
    const priceMax = parseNum(searchParams.get('max'))

    const result = await fetchPublicWholesaleProductsPage(supabase, {
      categoryNames,
      categoryName: categoryNames ? undefined : searchParams.get('category') ?? undefined,
      search,
      color,
      material,
      sort,
      priceMin,
      priceMax,
      offset: Number.isFinite(offset) ? offset : 0,
      limit: Number.isFinite(limit) ? limit : 12,
    })

    return NextResponse.json(result)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Error al cargar' },
      { status: 500 },
    )
  }
}
