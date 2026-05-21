import { STORE_INFINITE_BG_SRC } from '@/lib/store-theme'

export default function TiendaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <link rel="preload" as="image" href={STORE_INFINITE_BG_SRC} fetchPriority="high" />
      {children}
    </>
  )
}
