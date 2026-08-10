'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type WholesaleCartLine = {
  productId: string
  name: string
  unitPrice: number
  quantity: number
  imagePath: string | null
  categoryName: string
}

const MAX_LINE_QTY = 999

type CartContextValue = {
  lines: WholesaleCartLine[]
  addLine: (p: Omit<WholesaleCartLine, 'quantity'>) => void
  removeLine: (productId: string) => void
  setQty: (productId: string, quantity: number) => void
  clear: () => void
  subtotal: number
  itemCount: number
  drawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
}

const WholesaleCartContext = createContext<CartContextValue | null>(null)

export function WholesaleCartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<WholesaleCartLine[]>([])
  const [drawerOpen, setDrawerOpen] = useState(false)

  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const addLine = useCallback((p: Omit<WholesaleCartLine, 'quantity'>) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.productId === p.productId)
      if (i === -1) {
        return [...prev, { ...p, quantity: 1 }]
      }
      const next = [...prev]
      next[i] = {
        ...next[i]!,
        quantity: Math.min(next[i]!.quantity + 1, MAX_LINE_QTY),
        unitPrice: p.unitPrice,
        name: p.name,
        imagePath: p.imagePath ?? next[i]!.imagePath,
        categoryName: p.categoryName,
      }
      return next
    })
  }, [])

  const removeLine = useCallback((productId: string) => {
    setLines((prev) => prev.filter((l) => l.productId !== productId))
  }, [])

  const setQty = useCallback((productId: string, quantity: number) => {
    setLines((prev) =>
      prev
        .map((l) =>
          l.productId === productId
            ? { ...l, quantity: Math.min(MAX_LINE_QTY, Math.max(0, Math.floor(quantity))) }
            : l,
        )
        .filter((l) => l.quantity > 0),
    )
  }, [])

  const clear = useCallback(() => setLines([]), [])

  const subtotal = useMemo(
    () => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
    [lines],
  )

  const itemCount = useMemo(() => lines.reduce((n, l) => n + l.quantity, 0), [lines])

  const value = useMemo(
    () => ({
      lines,
      addLine,
      removeLine,
      setQty,
      clear,
      subtotal,
      itemCount,
      drawerOpen,
      openDrawer,
      closeDrawer,
    }),
    [
      lines,
      addLine,
      removeLine,
      setQty,
      clear,
      subtotal,
      itemCount,
      drawerOpen,
      openDrawer,
      closeDrawer,
    ],
  )

  return (
    <WholesaleCartContext.Provider value={value}>{children}</WholesaleCartContext.Provider>
  )
}

export function useWholesaleCart() {
  const ctx = useContext(WholesaleCartContext)
  if (!ctx) throw new Error('useWholesaleCart dentro de WholesaleCartProvider')
  return ctx
}
