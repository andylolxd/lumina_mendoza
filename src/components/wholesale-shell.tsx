'use client'

import { buildStoreWhatsAppUrl } from '@/lib/store-public-links'
import {
  WHOLESALE_BRAND_NAME,
  WHOLESALE_BRAND_TAGLINE,
  agTheme,
  wholesaleBrandFont,
} from '@/lib/wholesale-brand'
import {
  WHOLESALE_NAV_LINKS,
  categoryHref,
} from '@/lib/wholesale-categories'
import { WholesaleCartDrawer } from '@/components/wholesale-cart-drawer'
import { useWholesaleCart } from '@/context/wholesale-cart-context'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState, type ReactNode, type SVGProps } from 'react'

type Props = {
  children: ReactNode
}

const TRUST_ITEMS = [
  {
    title: 'Enviamos tu compra',
    text: 'Entregas a todo el país',
    Icon: IconTruck,
  },
  {
    title: 'Pagá como quieras',
    text: 'Transferencia, depósito o efectivo',
    Icon: IconWallet,
  },
  {
    title: 'Comprá con seguridad',
    text: 'Tus datos siempre protegidos',
    Icon: IconShield,
  },
] as const

export function WholesaleShell({ children }: Props) {
  const searchParams = useSearchParams()
  const activeCat = searchParams.get('cat')
  const [menuOpen, setMenuOpen] = useState(false)
  const [productsOpen, setProductsOpen] = useState(false)
  const [showCookie, setShowCookie] = useState(false)
  const { itemCount, drawerOpen, closeDrawer, openDrawer } = useWholesaleCart()

  useEffect(() => {
    setShowCookie(localStorage.getItem('ag-cookies') !== '1')
  }, [])

  function dismissCookies() {
    localStorage.setItem('ag-cookies', '1')
    setShowCookie(false)
  }

  function contactWhatsApp() {
    window.open(
      buildStoreWhatsAppUrl('Hola! Quiero consultar por compras mayoristas — Andy Garcia'),
      '_blank',
      'noopener,noreferrer',
    )
  }

  return (
    <div className={agTheme.page}>
      <header className={agTheme.header}>
        <div className={agTheme.headerTop}>
          <div className={agTheme.headerSideLeft}>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 md:hidden"
              aria-label="Menú"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>

          <Link href="/por-mayor" className={agTheme.headerLogoWrap}>
            <span className={`${agTheme.logo} ${wholesaleBrandFont.className}`}>{WHOLESALE_BRAND_NAME}</span>
            <span className={agTheme.logoSub}>{WHOLESALE_BRAND_TAGLINE}</span>
          </Link>

          <div className={agTheme.headerSideRight}>
            <button
              type="button"
              onClick={() => openDrawer()}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100"
              aria-label="Carrito"
            >
              <IconCart className="h-[18px] w-[18px]" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-900 px-1 text-[9px] font-semibold text-white">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={contactWhatsApp}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100"
              aria-label="WhatsApp"
            >
              <IconWhatsApp className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        <div className={agTheme.navRow}>
          <nav className={agTheme.navRowInner} aria-label="Principal">
            <div className={agTheme.nav}>
              <Link
                href="/por-mayor"
                className={`${agTheme.navLink} ${!activeCat ? agTheme.navLinkActive : ''}`}
              >
                Inicio
              </Link>
              <div
                className="relative"
                onMouseEnter={() => setProductsOpen(true)}
                onMouseLeave={() => setProductsOpen(false)}
              >
                <Link
                  href="/por-mayor?cat=productos"
                  className={`${agTheme.navLink} ${activeCat ? agTheme.navLinkActive : ''}`}
                >
                  Productos ▾
                </Link>
                {productsOpen && (
                  <div className={agTheme.navDropdown}>
                    <Link
                      href="/por-mayor?cat=productos"
                      className="block px-4 py-2 text-[11px] uppercase tracking-wider text-neutral-800 hover:bg-neutral-50"
                    >
                      Ver todos
                    </Link>
                    {WHOLESALE_NAV_LINKS.map((item) => (
                      <Link
                        key={`${item.slug}-${item.label}`}
                        href={categoryHref(item.slug)}
                        className={`block py-1.5 text-[11px] uppercase tracking-wider text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 ${item.indent ? 'pl-8 pr-4' : 'px-4'}`}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <button type="button" onClick={contactWhatsApp} className={agTheme.navLink}>
                Contacto
              </button>
              <Link href="/" className={agTheme.navLink}>
                Tienda Lumina
              </Link>
            </div>
          </nav>
        </div>

        {menuOpen && (
          <nav className={agTheme.mobileMenu} aria-label="Menú móvil">
            <ul className="space-y-3">
              <li>
                <Link href="/por-mayor" className={agTheme.navLink} onClick={() => setMenuOpen(false)}>
                  Inicio
                </Link>
              </li>
              <li className="text-[10px] uppercase tracking-wider text-neutral-400">Productos</li>
              {WHOLESALE_NAV_LINKS.map((item) => (
                <li key={`m-${item.slug}-${item.label}`}>
                  <Link
                    href={categoryHref(item.slug)}
                    className={`${agTheme.navLink} ${item.indent ? 'pl-3' : ''}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <button type="button" className={agTheme.navLink} onClick={contactWhatsApp}>
                  Contacto
                </button>
              </li>
              <li>
                <Link href="/" className={agTheme.navLink} onClick={() => setMenuOpen(false)}>
                  Tienda Lumina
                </Link>
              </li>
            </ul>
          </nav>
        )}
      </header>

      <div className={agTheme.trustBar}>
        <div className={agTheme.trustGrid}>
          {TRUST_ITEMS.map(({ title, text, Icon }, i) => (
            <div
              key={title}
              className={`${agTheme.trustCard} ${i < TRUST_ITEMS.length - 1 ? 'sm:border-r sm:border-neutral-200/70' : ''}`}
            >
              <div className={agTheme.trustIconWrap} aria-hidden>
                <Icon className="h-5 w-5 sm:h-[1.35rem] sm:w-[1.35rem]" />
              </div>
              <div className="min-w-0 flex-1 sm:flex-none">
                <p className={agTheme.trustTitle}>{title}</p>
                <p className={agTheme.trustText}>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <main className={agTheme.main}>{children}</main>

      <WholesaleCartDrawer open={drawerOpen} onClose={closeDrawer} />

      <footer className={agTheme.footer}>
        <p className={`${wholesaleBrandFont.className} text-base text-neutral-800`}>{WHOLESALE_BRAND_NAME}</p>
        <p className="mt-1">Catálogo mayorista · Mendoza</p>
        <p className="mt-3">
          <Link href="/" className="underline hover:text-neutral-700">
            Volver a Lumina Mendoza (retail)
          </Link>
        </p>
      </footer>

      {showCookie && (
        <div className={agTheme.cookieBar}>
          <div className={agTheme.cookieInner}>
            <p className="text-xs leading-relaxed text-neutral-600 sm:max-w-[70%]">
              Al navegar por este sitio <strong>aceptás el uso de cookies</strong> para agilizar tu
              experiencia de compra.
            </p>
            <button type="button" onClick={dismissCookies} className={`${agTheme.btnFilter} shrink-0`}>
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function IconTruck(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M3 7h11v8H3V7Z" />
      <path d="M14 10h4l3 3v2h-7v-5Z" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  )
}

function IconWallet(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M4 7h14a2 2 0 0 1 2 2v1H6a2 2 0 1 1 0-4h12" />
      <path d="M6 7V5a2 2 0 0 1 2-2h10v14H6a2 2 0 0 1-2-2V7" />
      <path d="M18 14h2v2h-2v-2Z" />
    </svg>
  )
}

function IconShield(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M12 3 4 6v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V6l-8-3Z" />
      <path d="m9.5 12 1.8 1.8L15 10" />
    </svg>
  )
}

function IconCart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" {...props}>
      <path d="M6 6h15l-1.5 9h-12L6 6Z" />
      <path d="M6 6 5 3H2" />
      <circle cx="9" cy="20" r="1.5" />
      <circle cx="18" cy="20" r="1.5" />
    </svg>
  )
}

function IconWhatsApp(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  )
}
