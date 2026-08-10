import { WholesaleCartProvider } from '@/context/wholesale-cart-context'
import type { ReactNode } from 'react'

export default function PorMayorLayout({ children }: { children: ReactNode }) {
  return <WholesaleCartProvider>{children}</WholesaleCartProvider>
}
