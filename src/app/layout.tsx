import type { Metadata } from 'next'
import { Geist, Geist_Mono, Playfair_Display } from 'next/font/google'
import { CANONICAL_APP_ORIGIN } from '@/lib/publicUrl'
import { AppProviders } from './providers'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  weight: ['500', '600'],
})

const siteTitle = 'Lumina Mendoza'
const siteDescription =
  'Joyeria y accesorios en Mendoza. Mira el catalogo y pedi por WhatsApp.'

/** Absolute PNG with extension — WhatsApp crawlers fail often on /opengraph-image routes. */
const ogImageUrl = `${CANONICAL_APP_ORIGIN}/og.png`

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_APP_ORIGIN),
  title: {
    default: siteTitle,
    template: `%s | ${siteTitle}`,
  },
  description: siteDescription,
  applicationName: siteTitle,
  keywords: [
    'Lumina Mendoza',
    'joyeria Mendoza',
    'accesorios',
    'aritos',
    'cadenas',
    'pulseras',
    'catalogo online',
  ],
  authors: [{ name: siteTitle }],
  creator: siteTitle,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: CANONICAL_APP_ORIGIN,
    siteName: siteTitle,
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: ogImageUrl,
        secureUrl: ogImageUrl,
        width: 1200,
        height: 630,
        alt: 'Lumina Mendoza',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
    images: [ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: '/images/logo-lm.png', type: 'image/png' }],
    apple: [{ url: '/images/logo-lm.png', type: 'image/png' }],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      suppressHydrationWarning
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
