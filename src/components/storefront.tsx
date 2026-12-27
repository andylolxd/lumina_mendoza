'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { StoreFooter } from '@/components/store-footer'
import { StoreHeader } from '@/components/store-header'
import { StoreProductCard } from '@/components/store-product-card'
import { StoreSessionLogoutButton } from '@/components/store-session-logout-button'
import { formatMoneyArs, sentenceLabel } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getProductImageUrl } from '@/lib/publicUrl'
import { buildCatalog, type StoreCategory, type StoreItem } from '@/lib/store-catalog'
import { categoryHeadline, categoryPath, normalizeText, slugify } from '@/lib/store-categories'
import type { CategoryRow } from '@/types/catalog'

const PAGE_SIZE = 24

type Sort = 'destacado' | 'menor' | 'mayor'

/** Foto de cada categoría y qué parte mostrar al recortarla. */
const CATEGORY_PHOTOS: Record<string, { src: string; position: string }> = {
  aritos: { src: '/images/categoria-aritos.webp', position: '66% 50%' },
  cadenas: { src: '/images/categoria-cadenas.webp', position: '64% 50%' },
  anillos: { src: '/images/categoria-anillos.webp', position: '63% 50%' },
  pulseras: { src: '/images/categoria-pulseras.webp', position: '64% 50%' },
  tobilleras: { src: '/images/categoria-tobilleras.webp', position: '72% 50%' },
  dijes: { src: '/images/categoria-dijes.webp', position: '64% 50%' },
  ellos: { src: '/images/categoria-ellos.webp', position: '60% 60%' },
}

function categoryPhoto(cat: StoreCategory, items: StoreItem[]) {
  const known = CATEGORY_PHOTOS[cat.slug] ?? CATEGORY_PHOTOS[`${cat.slug}s`]
  if (known) return known
  for (const it of items) {
    if (it.category.id !== cat.id) continue
    const path = collectProductImagePaths(it.product)[0]
    const src = path ? getProductImageUrl(path, 'hero') : null
    if (src) return { src, position: '50% 50%' }
  }
  return null
}

const ADMIN_LINKS = [
  ['/admin/catalog', 'Catálogo'],
  ['/admin/stock', 'Stock'],
  ['/admin/pedidos', 'Pedidos'],
  ['/admin/por-mayor', 'Por mayor'],
  ['/admin/equipo', 'Equipo'],
] as const

export function Storefront({
  categories: rows,
  isAdminSession = false,
}: {
  categories: CategoryRow[]
  isAdminSession?: boolean
}) {
  const catalogRef = useRef<HTMLElement>(null)
  const params = useSearchParams()
  const [query, setQuery] = useState(() => params.get('q') ?? '')
  const [sort, setSort] = useState<Sort>(() => {
    const o = params.get('orden')
    return o === 'menor' || o === 'mayor' ? o : 'destacado'
  })

  // La búsqueda y el orden también quedan en la URL: al volver de un producto siguen ahí.
  useEffect(() => {
    const t = setTimeout(() => {
      const url = new URL(window.location.href)
      const before = url.search
      if (query.trim()) url.searchParams.set('q', query.trim())
      else url.searchParams.delete('q')
      if (sort === 'destacado') url.searchParams.delete('orden')
      else url.searchParams.set('orden', sort)
      if (url.search !== before) window.history.replaceState(null, '', url)
    }, 400)
    return () => clearTimeout(t)
  }, [query, sort])

  const { categories, items } = useMemo(() => buildCatalog(rows), [rows])

  const activeCategory = categories.find((c) => c.slug === params.get('cat')) ?? null
  const inCategory = useMemo(
    () => (activeCategory ? items.filter((it) => it.category.id === activeCategory.id) : items),
    [items, activeCategory],
  )

  const types = useMemo(() => {
    if (!activeCategory) return []
    const names = [...new Set(inCategory.flatMap((it) => (it.type ? [it.type] : [])))]
    return names.length > 1 ? names : []
  }, [activeCategory, inCategory])
  const activeType = types.find((t) => slugify(t) === params.get('tipo')) ?? null

  const inType = useMemo(
    () => (activeType ? inCategory.filter((it) => it.type === activeType) : inCategory),
    [inCategory, activeType],
  )
  const prices = useMemo(
    () => [...new Set(inType.map((it) => Number(it.product.price)))].sort((a, b) => a - b),
    [inType],
  )
  const priceParam = Number(params.get('precio'))
  const activePrice = prices.includes(priceParam) ? priceParam : null

  const search = useDeferredValue(normalizeText(query))
  const results = useMemo(() => {
    const words = search.split(/\s+/).filter(Boolean)
    const list = inType.filter(
      (it) =>
        (activePrice == null || Number(it.product.price) === activePrice) &&
        words.every((w) => it.searchText.includes(w)),
    )
    if (sort === 'destacado') return list
    const dir = sort === 'menor' ? 1 : -1
    return [...list].sort((a, b) => dir * (Number(a.product.price) - Number(b.product.price)))
  }, [inType, activePrice, search, sort])

  /** Los filtros viven en la URL: se pueden compartir y funciona «Atrás». */
  function navigate(
    next: { cat?: string | null; tipo?: string | null; precio?: number | null },
    search = query,
  ) {
    const q = new URLSearchParams()
    if (next.cat) q.set('cat', next.cat)
    if (next.tipo) q.set('tipo', next.tipo)
    if (next.precio) q.set('precio', String(next.precio))
    if (search.trim()) q.set('q', search.trim())
    if (sort !== 'destacado') q.set('orden', sort)
    const qs = q.toString()
    window.history.pushState(null, '', qs ? `/?${qs}` : '/')
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function clearFilters() {
    setQuery('')
    navigate({}, '')
  }

  const cat = activeCategory?.slug
  const tipo = activeType ? slugify(activeType) : null
  const gridView = `${cat ?? ''}|${tipo ?? ''}|${activePrice ?? ''}|${search}|${sort}`
  const filtered = Boolean(activeCategory || activePrice || query)

  return (
    <div className="tienda min-h-dvh">
      <a
        href="#catalogo"
        className="btn btn-primary absolute left-4 top-2 z-50 -translate-y-20 focus:translate-y-0"
      >
        Ir al catálogo
      </a>

      {isAdminSession ? (
        <div className="bg-[#2b1714] text-[#fbeee9]">
          <nav
            aria-label="Panel del local"
            className="scrollbar-none mx-auto flex max-w-6xl items-center gap-5 overflow-x-auto px-4 text-[0.875rem] font-medium sm:px-6"
          >
            {ADMIN_LINKS.map(([href, label]) => (
              <Link
                key={href}
                prefetch={false}
                href={href}
                className="flex min-h-11 flex-none items-center underline-offset-4 hover:underline"
              >
                {label}
              </Link>
            ))}
            <StoreSessionLogoutButton />
          </nav>
        </div>
      ) : null}

      <StoreHeader />

      <main>
        <section className="relative isolate overflow-hidden bg-[#2b1714] text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/portada.webp"
            alt=""
            width={1400}
            height={448}
            fetchPriority="high"
            className="absolute inset-x-0 top-0 -z-10 h-[19rem] w-full object-cover object-[43%_50%] sm:h-full sm:object-[50%_50%]"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 -z-10 h-[19.1rem] bg-gradient-to-t from-[#2b1714] via-transparent to-transparent sm:h-full sm:bg-gradient-to-r sm:from-[#1f0f0c]/90 sm:via-[#1f0f0c]/50"
          />
          <div className="mx-auto flex max-w-6xl flex-col justify-end px-4 pb-9 pt-[17.25rem] sm:min-h-[27rem] sm:justify-center sm:px-6 sm:py-14">
            <h1 className="max-w-[13ch] text-balance font-display text-[2.375rem] font-semibold leading-[1.06] sm:text-[3.25rem]">
              {activeCategory ? categoryHeadline(activeCategory.name) : 'Joyas de acero quirúrgico'}
            </h1>
            <p className="mt-4 max-w-[36ch] text-[1.0625rem] leading-relaxed text-[#fbeee9]">
              Elegí lo que te gusta y mandanos el pedido por WhatsApp.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href="#catalogo" className="btn bg-white text-[#3a1d18] hover:bg-[#f6e4dc]">
                Ver catálogo
              </a>
              <p className="text-[0.9375rem] font-semibold">Oferta en compras: 10%</p>
            </div>
          </div>
        </section>

        {categories.length === 0 ? (
          <p className="mx-auto max-w-6xl px-4 py-20 text-center text-muted sm:px-6">
            No pudimos mostrar el catálogo. Probá recargar la página en unos minutos.
          </p>
        ) : (
          <>
            <section aria-label="Categorías" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-4">
                {categories.map((c, i) => {
                  const photo = categoryPhoto(c, items)
                  return (
                    <li key={c.id} className={i < 2 ? 'sm:col-span-3' : i === categories.length - 1 && categories.length % 2 === 1 ? 'col-span-2' : 'sm:col-span-2'}>
                      <a
                        href={categoryPath(c.slug)}
                        aria-current={cat === c.slug ? 'page' : undefined}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey) return
                          e.preventDefault()
                          navigate({ cat: c.slug })
                        }}
                        className={`group relative isolate flex h-40 w-full items-end overflow-hidden rounded-2xl bg-[#3a211b] text-left text-white ${i < 2 ? 'sm:h-56' : 'sm:h-44'}`}
                      >
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photo.src}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            style={{ objectPosition: photo.position }}
                            className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        ) : null}
                        <span
                          aria-hidden
                          className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1f0f0c]/90 via-[#1f0f0c]/20 to-transparent"
                        />
                        <span className="p-4">
                          <span className="block font-display text-[1.375rem] font-semibold leading-tight sm:text-[1.625rem]">
                            {c.label}
                          </span>
                          <span className="text-[0.875rem] tabular-nums text-[#fbeee9]">
                            {c.count} {c.count === 1 ? 'producto' : 'productos'}
                          </span>
                        </span>
                      </a>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section
              id="catalogo"
              ref={catalogRef}
              aria-labelledby="catalogo-titulo"
              className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-16 pt-10 sm:px-6 sm:pt-14"
            >
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                <div>
                  <h2
                    id="catalogo-titulo"
                    className="font-display text-[1.875rem] font-semibold leading-tight sm:text-4xl"
                  >
                    {activeCategory ? activeCategory.label : 'Todo el catálogo'}
                  </h2>
                  <p className="mt-1 text-[0.9375rem] tabular-nums text-muted" aria-live="polite">
                    {results.length} {results.length === 1 ? 'producto' : 'productos'}
                  </p>
                </div>
                <div className="flex w-full gap-2 sm:w-auto">
                  <input
                    id="buscar"
                    type="search"
                    aria-label="Buscar en el catálogo"
                    placeholder="Buscar"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="field min-w-0 flex-1 sm:w-64"
                  />
                  <select
                    id="orden"
                    aria-label="Ordenar"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as Sort)}
                    className="field !w-auto flex-none"
                  >
                    <option value="destacado">Destacados</option>
                    <option value="menor">Menor precio</option>
                    <option value="mayor">Mayor precio</option>
                  </select>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <FilterRow label="Categoría" active={cat ?? null}>
                  <Chip on={!activeCategory} onClick={() => navigate({})}>
                    Todo
                  </Chip>
                  {categories.map((c) => (
                    <Chip key={c.id} on={cat === c.slug} onClick={() => navigate({ cat: c.slug })}>
                      {c.label}
                    </Chip>
                  ))}
                </FilterRow>
                {types.length > 0 ? (
                  <FilterRow label="Tipo" active={tipo}>
                    <Chip on={!activeType} onClick={() => navigate({ cat })}>
                      Todos
                    </Chip>
                    {types.map((t) => (
                      <Chip
                        key={t}
                        on={activeType === t}
                        onClick={() => navigate({ cat, tipo: slugify(t) })}
                      >
                        {sentenceLabel(t)}
                      </Chip>
                    ))}
                  </FilterRow>
                ) : null}
                {prices.length > 1 ? (
                  <FilterRow label="Precio" active={activePrice}>
                    {prices.map((n) => (
                      <Chip
                        key={n}
                        on={activePrice === n}
                        onClick={() => navigate({ cat, tipo, precio: activePrice === n ? null : n })}
                      >
                        {formatMoneyArs(n)}
                      </Chip>
                    ))}
                  </FilterRow>
                ) : null}
              </div>

              {results.length === 0 ? (
                <div className="mt-8 rounded-2xl bg-tint px-6 py-12 text-center">
                  <p className="text-lg font-semibold">No encontramos productos con esos filtros</p>
                  <button type="button" onClick={clearFilters} className="btn btn-primary mt-5">
                    Ver todo el catálogo
                  </button>
                </div>
              ) : (
                <ProductGrid
                  key={gridView}
                  view={gridView}
                  items={results}
                />
              )}
              {filtered && results.length > 0 ? (
                <p className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="min-h-11 text-[0.9375rem] font-medium text-copper underline underline-offset-4"
                  >
                    Quitar filtros
                  </button>
                </p>
              ) : null}
            </section>

            <section className="bg-tint">
              <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-6 px-4 py-12 sm:px-6 md:grid-cols-[1fr_1.6fr] md:py-16">
                <h2 className="font-display text-[1.875rem] font-semibold leading-tight">Cómo comprar</h2>
                <ol className="list-decimal space-y-3 pl-5 text-[1.0625rem] leading-relaxed marker:font-semibold marker:text-copper">
                  <li>Agregá al carrito lo que te guste.</li>
                  <li>Tocá «Comprar por WhatsApp»: se abre el chat con tu pedido ya escrito.</li>
                  <li>Te confirmamos la disponibilidad y coordinamos la entrega.</li>
                </ol>
              </div>
            </section>
          </>
        )}
      </main>
      <StoreFooter />
    </div>
  )
}

function FilterRow({
  label,
  active,
  children,
}: {
  label: string
  /** Al cambiar, el filtro elegido se desplaza a la vista (en celular la fila se desliza). */
  active: string | number | null
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = ref.current
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !chip) return
    row.scrollLeft +=
      chip.getBoundingClientRect().left - row.getBoundingClientRect().left - 16
  }, [active])

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {children}
    </div>
  )
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

/** Cuántos productos se habían cargado en cada vista: al volver de un producto se conserva el lugar. */
const loadedByView = new Map<string, number>()

function ProductGrid({ view, items }: { view: string; items: StoreItem[] }) {
  const [limit, setLimit] = useState(() => loadedByView.get(view) ?? PAGE_SIZE)
  const remaining = items.length - limit

  function showMore() {
    loadedByView.set(view, limit + PAGE_SIZE)
    setLimit(limit + PAGE_SIZE)
  }

  return (
    <>
      <ul className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
        {items.slice(0, limit).map((it) => (
          <li key={it.product.id} className="min-w-0">
            <StoreProductCard product={it.product} category={it.category} />
          </li>
        ))}
      </ul>
      {remaining > 0 ? (
        <div className="mt-10 text-center">
          <button type="button" onClick={showMore} className="btn btn-primary px-8">
            Ver más productos ({remaining})
          </button>
        </div>
      ) : null}
    </>
  )
}
