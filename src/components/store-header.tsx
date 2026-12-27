'use client'

import Link from 'next/link'
import { useState } from 'react'
import { StoreCartDrawer } from '@/components/store-cart-drawer'
import { useCart } from '@/context/cart-context'
import { formatMoneyArs } from '@/lib/format'

/** Cabecera de la tienda con el carrito y, en celular, la barra fija de abajo. */
export function StoreHeader() {
  const { lines, subtotal } = useCart()
  const [cartOpen, setCartOpen] = useState(false)
  const cartCount = lines.reduce((n, l) => n + l.quantity, 0)

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-page">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="font-display text-[1.375rem] font-semibold leading-none sm:text-2xl">
            Lumina Mendoza
          </Link>
          <div className="flex items-center gap-2 sm:gap-6">
            <Link
              href="/por-mayor"
              className="hidden min-h-11 items-center text-[0.9375rem] font-medium underline-offset-4 hover:underline sm:flex"
            >
              Venta por mayor
            </Link>
            <button type="button" onClick={() => setCartOpen(true)} className="btn btn-primary">
              Carrito
              {cartCount > 0 ? (
                <span className="min-w-6 rounded-full bg-white px-1.5 py-0.5 text-[0.8125rem] font-bold tabular-nums text-[#3a1d18]">
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {cartCount > 0 && !cartOpen ? (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page px-4 pt-3 sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="btn btn-primary w-full justify-between"
          >
            <span>Ver carrito ({cartCount})</span>
            <span className="tabular-nums">{formatMoneyArs(subtotal)}</span>
          </button>
        </div>
      ) : null}

      <StoreCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  )
}
