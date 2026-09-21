import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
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

const siteTitle = 'Lumina Mendoza'
const siteDescription =
  'Joyería y accesorios en Mendoza. Mirá el catálogo y pedí por WhatsApp.'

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
    'joyería Mendoza',
    'accesorios',
    'aritos',
    'cadenas',
    'pulseras',
    'catálogo online',
  ],
  authors: [{ name: siteTitle }],
  creator: siteTitle,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: '/',
    siteName: siteTitle,
    title: siteTitle,
    description: siteDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: '/images/category-lm-logo.png', type: 'image/png' }],
    apple: [{ url: '/images/category-lm-logo.png', type: 'image/png' }],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
