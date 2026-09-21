import type { MetadataRoute } from 'next'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    {
      url: CANONICAL_APP_ORIGIN,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${CANONICAL_APP_ORIGIN}/por-mayor`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ]
}
