import type { MetadataRoute } from 'next'
import { fetchPublicCatalogCached } from '@/lib/fetch-catalog-cached'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'
import { categoryPath, summarizeCategories } from '@/lib/store-categories'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = await fetchPublicCatalogCached()
    .then(summarizeCategories)
    .catch(() => [])
  return [
    { url: `${CANONICAL_APP_ORIGIN}/`, changeFrequency: 'daily', priority: 1 },
    ...categories.map((c) => ({
      url: `${CANONICAL_APP_ORIGIN}${categoryPath(c.slug)}`,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    { url: `${CANONICAL_APP_ORIGIN}/por-mayor`, changeFrequency: 'daily', priority: 0.7 },
  ]
}
