import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="tienda flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-xl font-semibold">Lumina Mendoza</p>
      <h1 className="mt-6 font-display text-3xl font-semibold">No encontramos esta página</h1>
      <p className="mt-2 text-muted">Puede que el producto ya no esté a la venta.</p>
      <Link href="/" className="btn btn-primary mt-6">
        Ver el catálogo
      </Link>
    </main>
  )
}
