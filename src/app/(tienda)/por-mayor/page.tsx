import { WholesaleShell } from '@/components/wholesale-shell'
import { WholesaleStorefront } from '@/components/wholesale-storefront'
import { fetchWholesaleCategorySummaries } from '@/lib/fetch-wholesale'
import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata = {
  title: 'Andy Garcia — Por mayor',
  description: 'Catálogo mayorista de joyería y accesorios — Andy Garcia, Mendoza.',
}

export default async function PorMayorPublicPage() {
  const supabase = await createClient()
  let categories: Awaited<ReturnType<typeof fetchWholesaleCategorySummaries>> = []
  let error: string | null = null
  try {
    categories = await fetchWholesaleCategorySummaries(supabase)
  } catch (e) {
    error = e instanceof Error ? e.message : 'No se pudo cargar el catálogo por mayor.'
  }

  const totalProducts = categories.reduce((s, c) => s + c.count, 0)

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf8f6] p-8 text-neutral-500">Cargando…</div>}>
      <WholesaleShell>
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error.includes('wholesale_products')
              ? 'Falta aplicar la migración 022_wholesale_products.sql en Supabase.'
              : error}
          </p>
        ) : (
          <Suspense fallback={<p className="text-sm text-neutral-400">Cargando catálogo…</p>}>
            <WholesaleStorefront categories={categories} totalProducts={totalProducts} />
          </Suspense>
        )}
      </WholesaleShell>
    </Suspense>
  )
}
