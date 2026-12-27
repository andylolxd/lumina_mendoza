import type { Metadata } from 'next'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'

export const siteName = 'Lumina Mendoza'
export const siteTitle = 'Lumina Mendoza | Joyas de acero quirúrgico en Mendoza'
export const siteDescription =
  'Aritos, cadenas, anillos y pulseras de acero quirúrgico en Mendoza. Mirá el catálogo con precios y hacé tu pedido por WhatsApp.'

/** URL absoluta con extensión: WhatsApp suele fallar con rutas /opengraph-image. */
const ogImageUrl = `${CANONICAL_APP_ORIGIN}/og-tienda.jpg`

export function socialMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string
  description: string
  path: string
  /** Foto propia; sin ella se usa la imagen general de la tienda. */
  image?: { url: string; width: number; height: number; alt: string }
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  return {
    openGraph: {
      type: 'website',
      locale: 'es_AR',
      url: `${CANONICAL_APP_ORIGIN}${path}`,
      siteName,
      title,
      description,
      images: [
        image ?? {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          alt: 'Aros dorados de Lumina Mendoza',
          type: 'image/jpeg',
        },
      ],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image?.url ?? ogImageUrl] },
  }
}
