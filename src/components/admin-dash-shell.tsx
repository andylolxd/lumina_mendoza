'use client'

import { StoreCartDrawer } from '@/components/store-cart-drawer'
import { LogoutButton } from '@/components/logout-button'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useCart } from '@/context/cart-context'

const SECTIONS = [
  ['/admin/catalog', 'Catálogo'],
  ['/admin/stock', 'Stock'],
  ['/admin/pedidos', 'Pedidos'],
  ['/admin/por-mayor', 'Por mayor'],
  ['/admin/equipo', 'Equipo'],
] as const

const quietLink =
  'flex min-h-11 items-center px-2 text-[0.9375rem] font-medium text-muted transition-colors hover:text-ink'

function normalizePathname(p: string) {
  const t = p.replace(/\/$/, '')
  return t === '' ? '/' : t
}

/** Ruta actual pertenece a la sección del admin (misma ruta o subruta). */
function isAdminSectionActive(pathname: string, sectionHref: string) {
  const cur = normalizePathname(pathname)
  const base = normalizePathname(sectionHref)
  if (cur === base) return true
  return cur.startsWith(`${base}/`)
}

export function AdminDashShell({ children }: { children: React.ReactNode }) {
  const [cartOpen, setCartOpen] = useState(false)
  const { lines } = useCart()
  const cartCount = lines.reduce((n, l) => n + l.quantity, 0)
  const pathname = usePathname() ?? ''

  return (
    <div className="panel flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-page">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex min-h-16 items-center justify-between gap-3">
            <Link prefetch={false} href="/admin/catalog" className="font-display text-xl font-semibold leading-tight">
              Lumina Mendoza
            </Link>
            <div className="flex items-center gap-1 sm:gap-3">
              <Link prefetch={false} href="/" className={quietLink}>
                Ver tienda
              </Link>
              <LogoutButton />
              {cartCount > 0 ? (
                <button type="button" onClick={() => setCartOpen(true)} className="btn btn-primary">
                  Carrito ({cartCount})
                </button>
              ) : null}
            </div>
          </div>
          <nav
            aria-label="Secciones del panel"
            className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0"
          >
            {SECTIONS.map(([href, label]) => {
              const active =
                isAdminSectionActive(pathname, href) ||
                (href === '/admin/catalog' && normalizePathname(pathname) === '/admin')
              return (
                <Link
                  key={href}
                  prefetch={false}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-11 flex-none items-center border-b-2 px-3 text-[0.9375rem] font-medium transition-colors ${
                    active
                      ? 'border-copper text-ink'
                      : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
          </nav>
        </div>
      </header>
      <StoreCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} title="Tu carrito" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 sm:px-6">{children}</main>
    </div>
  )
}
