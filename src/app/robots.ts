import type { MetadataRoute } from 'next'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/'],
    },
    sitemap: `${CANONICAL_APP_ORIGIN}/sitemap.xml`,
  }
}
