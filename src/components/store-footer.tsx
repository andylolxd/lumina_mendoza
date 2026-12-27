import Link from 'next/link'
import {
  STORE_INSTAGRAM_URL,
  STORE_TIKTOK_URL,
  buildStoreWhatsAppUrl,
} from '@/lib/store-public-links'

const linkClass =
  'inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-white'

export function StoreFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-[#2b1714] text-[#fbeee9]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-28 pt-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] md:pb-12">
        <div>
          <p className="font-display text-2xl font-semibold">Lumina Mendoza</p>
          <p className="mt-2 max-w-xs text-[0.9375rem] leading-relaxed text-[#e3c9bf]">
            Joyería y accesorios de acero quirúrgico en Mendoza.
          </p>
        </div>
        <nav aria-label="Redes y contacto" className="flex flex-col items-start">
          <a href={buildStoreWhatsAppUrl()} target="_blank" rel="noopener noreferrer" className={linkClass}>
            WhatsApp
          </a>
          <a href={STORE_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            Instagram
          </a>
          <a href={STORE_TIKTOK_URL} target="_blank" rel="noopener noreferrer" className={linkClass}>
            TikTok
          </a>
        </nav>
        <nav aria-label="Otros accesos" className="flex flex-col items-start">
          <Link href="/por-mayor" className={linkClass}>
            Venta por mayor
          </Link>
          <Link href="/admin/login" className={linkClass}>
            Acceso del local
          </Link>
        </nav>
        <p className="border-t border-white/15 pt-5 text-[0.8125rem] text-[#e3c9bf] md:col-span-3">
          © {year} Lumina Mendoza. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  )
}
