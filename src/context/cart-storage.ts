import type { CartLine } from '@/context/cart-context'

const KEY = 'lumina-carrito-v1'
const EMPTY: CartLine[] = []

let lines: CartLine[] = EMPTY
let loaded = false
const listeners = new Set<() => void>()

function isLine(x: unknown): x is CartLine {
  if (x == null || typeof x !== 'object') return false
  const l = x as Record<string, unknown>
  return (
    typeof l.productId === 'string' &&
    typeof l.name === 'string' &&
    typeof l.unitPrice === 'number' &&
    typeof l.quantity === 'number' &&
    l.quantity > 0 &&
    typeof l.categoryId === 'string' &&
    typeof l.categoryName === 'string'
  )
}

function read(): CartLine[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    const valid = Array.isArray(raw) ? raw.filter(isLine) : []
    return valid.length > 0 ? valid : EMPTY
  } catch {
    return EMPTY
  }
}

/** Carrito guardado en el dispositivo: sobrevive a recargas. El precio final lo confirma el servidor. */
export const cartStorage = {
  subscribe(cb: () => void) {
    listeners.add(cb)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return
      lines = read()
      cb()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(cb)
      window.removeEventListener('storage', onStorage)
    }
  },
  getSnapshot(): CartLine[] {
    if (!loaded) {
      lines = read()
      loaded = true
    }
    return lines
  },
  getServerSnapshot(): CartLine[] {
    return EMPTY
  },
  update(fn: (prev: CartLine[]) => CartLine[]) {
    lines = fn(cartStorage.getSnapshot())
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
      /* modo privado o sin espacio: sigue en memoria */
    }
    listeners.forEach((l) => l())
  },
}
