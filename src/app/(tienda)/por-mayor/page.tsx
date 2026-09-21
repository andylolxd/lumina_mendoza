import { WholesaleShell } from '@/components/wholesale-shell'
import { WholesaleStorefront } from '@/components/wholesale-storefront'
import { fetchWholesaleCategorySummaries } from '@/lib/fetch-wholesale'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const wholesaleTitle = 'Andy Garcia - Por mayor'
const wholesaleDescription =
  'Catalogo mayorista de joyeria y accesorios. Andy Garcia, Mendoza.'
const ogImageUrl = `${CANONICAL_APP_ORIGIN}/og-por-mayor.png`

export const metadata: Metadata = {
  title: { absolute: wholesaleTitle },
  description: wholesaleDescription,
  alternates: {
    canonical: '/por-mayor',
  },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: `${CANONICAL_APP_ORIGIN}/por-mayor`,
    siteName: 'Andy Garcia',
    title: wholesaleTitle,
    description: wholesaleDescription,
    images: [
      {
        url: ogImageUrl,
        secureUrl: ogImageUrl,
        width: 1200,
        height: 630,
        alt: 'Andy Garcia por mayor',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: wholesaleTitle,
    description: wholesaleDescription,
    images: [ogImageUrl],
  },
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
