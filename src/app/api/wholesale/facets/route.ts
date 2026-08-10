import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { fetchWholesaleFacets } from '@/lib/fetch-wholesale'
import { resolveCategoryDbNames } from '@/lib/wholesale-categories'

function parseNum(v: string | null): number | undefined {
  if (v == null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const supabase = await createClient()

  try {
    const catSlug = searchParams.get('cat') ?? undefined
    const categoryNames =
      catSlug && catSlug !== 'productos' && catSlug !== 'todos'
        ? (resolveCategoryDbNames(catSlug) ?? undefined)
        : undefined
    const search = searchParams.get('q') ?? undefined
    const color = searchParams.get('color') ?? undefined
    const material = searchParams.get('material') ?? undefined
    const priceMin = parseNum(searchParams.get('min'))
    const priceMax = parseNum(searchParams.get('max'))

    const facets = await fetchWholesaleFacets(supabase, {
      categoryNames,
      search,
      color,
      material,
      priceMin,
      priceMax,
    })

    return NextResponse.json(facets)
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Error al cargar filtros' },
      { status: 500 },
    )
  }
}
