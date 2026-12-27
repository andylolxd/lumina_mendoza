import type { Metadata } from 'next'
import { Storefront } from '@/components/storefront'
import { fetchCategoriesWithNested } from '@/lib/fetch-catalog'
import { fetchPublicCatalogCached } from '@/lib/fetch-catalog-cached'
import { formatMoneyArs } from '@/lib/format'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'
import {
  categoryDescription,
  categoryPath,
  summarizeCategories,
  type StoreCategorySummary,
} from '@/lib/store-categories'
import {
  STORE_INSTAGRAM_URL,
  STORE_TIKTOK_URL,
  getStoreWhatsAppE164Digits,
} from '@/lib/store-public-links'
import { siteDescription, siteName, siteTitle, socialMetadata } from '@/lib/store-seo'
import { createClient } from '@/lib/supabase/server'
import type { CategoryRow } from '@/types/catalog'

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }

async function publicCatalog(): Promise<CategoryRow[]> {
  try {
    return await fetchPublicCatalogCached()
  } catch {
    return []
  }
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { cat } = await searchParams
  const category =
    typeof cat === 'string'
      ? summarizeCategories(await publicCatalog()).find((c) => c.slug === cat)
      : undefined

  const path = category ? categoryPath(category.slug) : '/'
  const title = category ? `${category.headline} en Mendoza | ${siteName}` : siteTitle
  const description = category ? categoryDescription(category) : siteDescription
  return {
    title: { absolute: title },
    description,
    // Los filtros por tipo y precio apuntan a la categoría para no duplicar contenido.
    alternates: { canonical: path },
    ...socialMetadata({ title, description, path }),
  }
}

/** Sesión del panel: ve el catálogo sin caché y la barra de accesos. */
async function adminCatalog(): Promise<CategoryRow[] | null> {
  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getSession()
    if (!data.session?.user?.email) return null
    const { data: ok } = await supabase.rpc('current_user_is_admin')
    if (ok !== true) return null
    return await fetchCategoriesWithNested(supabase, { storefrontOnly: true })
  } catch {
    return null
  }
}

function structuredData(summary: StoreCategorySummary[], current?: StoreCategorySummary) {
  const store = {
    '@type': 'JewelryStore',
    '@id': `${CANONICAL_APP_ORIGIN}/#tienda`,
    name: siteName,
    description: siteDescription,
    url: CANONICAL_APP_ORIGIN,
    logo: `${CANONICAL_APP_ORIGIN}/images/logo-lm.png`,
    image: `${CANONICAL_APP_ORIGIN}/og-tienda.jpg`,
    telephone: `+${getStoreWhatsAppE164Digits()}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Mendoza',
      addressRegion: 'Mendoza',
      addressCountry: 'AR',
    },
    currenciesAccepted: 'ARS',
    ...(summary.length > 0
      ? {
          priceRange: `${formatMoneyArs(Math.min(...summary.map((c) => c.minPrice)))} - ${formatMoneyArs(Math.max(...summary.map((c) => c.maxPrice)))}`,
        }
      : {}),
    sameAs: [STORE_INSTAGRAM_URL, STORE_TIKTOK_URL],
  }
  const site = {
    '@type': 'WebSite',
    '@id': `${CANONICAL_APP_ORIGIN}/#sitio`,
    name: siteName,
    url: CANONICAL_APP_ORIGIN,
    inLanguage: 'es-AR',
    publisher: { '@id': store['@id'] },
  }
  const breadcrumb = current && {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: CANONICAL_APP_ORIGIN },
      {
        '@type': 'ListItem',
        position: 2,
        name: current.name,
        item: `${CANONICAL_APP_ORIGIN}${categoryPath(current.slug)}`,
      },
    ],
  }
  return {
    '@context': 'https://schema.org',
    '@graph': breadcrumb ? [store, site, breadcrumb] : [store, site],
  }
}

export default async function HomePage({ searchParams }: Props) {
  // Fuera de los try: así Next detecta que la página depende de cada visita.
  const { cat } = await searchParams
  const admin = await adminCatalog()
  const categories = admin ?? (await publicCatalog())
  const summary = summarizeCategories(categories)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            structuredData(
              summary,
              summary.find((c) => c.slug === cat),
            ),
          ).replace(/</g, '\\u003c'),
        }}
      />
      <Storefront categories={categories} isAdminSession={admin != null} />
    </>
  )
}
