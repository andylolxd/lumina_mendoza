import type { MetadataRoute } from 'next'
import { fetchPublicCatalogCached } from '@/lib/fetch-catalog-cached'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'
import { buildCatalog, productPath } from '@/lib/store-catalog'
import { categoryPath, summarizeCategories } from '@/lib/store-categories'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await fetchPublicCatalogCached().catch(() => [])
  const categories = summarizeCategories(rows)
  return [
    { url: `${CANONICAL_APP_ORIGIN}/`, changeFrequency: 'daily', priority: 1 },
    ...categories.map((c) => ({
      url: `${CANONICAL_APP_ORIGIN}${categoryPath(c.slug)}`,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...buildCatalog(rows).items.map((it) => ({
      url: `${CANONICAL_APP_ORIGIN}${productPath(it.product)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    { url: `${CANONICAL_APP_ORIGIN}/por-mayor`, changeFrequency: 'daily', priority: 0.7 },
  ]
}
