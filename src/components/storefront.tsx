'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { StoreCartDrawer } from '@/components/store-cart-drawer'
import { StoreFooter } from '@/components/store-footer'
import { StoreProductCard, type StoreCategoryMeta } from '@/components/store-product-card'
import { StoreSessionLogoutButton } from '@/components/store-session-logout-button'
import {
  ProductImageLightbox,
  productLightboxFocusLowerForCategory,
  type ProductLightboxPayload,
} from '@/components/product-image-lightbox'
import { useCart } from '@/context/cart-context'
import { formatMoneyArs, sentenceLabel } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getProductImageUrl } from '@/lib/publicUrl'
import { categoryHeadline, categoryPath, normalizeText, slugify } from '@/lib/store-categories'
import { isCategoryHiddenOnStorefront } from '@/lib/store-hidden-categories'
import type { CategoryRow, ProductRow } from '@/types/catalog'

const PAGE_SIZE = 24

type Item = {
  product: ProductRow
  category: StoreCategoryMeta
  categorySlug: string
  /** Subcategoría; null cuando la subcategoría es solo un precio («8000»). */
  type: string | null
  searchText: string
}

type StoreCategory = StoreCategoryMeta & { slug: string; label: string; count: number }

type Sort = 'destacado' | 'menor' | 'mayor'

function byOrder<T extends { sort_order: number }>(arr: T[] | null | undefined): T[] {
  return [...(arr ?? [])].sort((a, b) => a.sort_order - b.sort_order)
}

function isPriceName(name: string): boolean {
  return /^[\s$.\d]+$/.test(name)
}

/** Aplana categoría → subcategoría → precio en una sola lista filtrable. */
function buildCatalog(rows: CategoryRow[]): { categories: StoreCategory[]; items: Item[] } {
  const visible = byOrder(rows).filter((c) => !isCategoryHiddenOnStorefront(c.name))
  const isEllos = (c: CategoryRow) => /^ellos?$/.test(normalizeText(c.name))
  const sorted = [...visible.filter((c) => !isEllos(c)), ...visible.filter(isEllos)]

  const items: Item[] = []
  const categories: StoreCategory[] = []
  for (const c of sorted) {
    const category = { id: c.id, name: c.name, sortOrder: c.sort_order }
    const slug = slugify(c.name)
    const before = items.length
    for (const s of byOrder(c.subcategories)) {
      const type = isPriceName(s.name) ? null : s.name
      const products = [
        ...byOrder(s.products),
        ...byOrder(s.subsubcategorias).flatMap((ss) => byOrder(ss.products)),
      ]
      for (const product of products) {
        if (!product.active) continue
        items.push({
          product,
          category,
          categorySlug: slug,
          type,
          searchText: normalizeText(`${product.name} ${product.description ?? ''} ${c.name} ${type ?? ''}`),
        })
      }
    }
    const count = items.length - before
    if (count > 0) categories.push({ ...category, slug, label: sentenceLabel(c.name), count })
  }
  return { categories, items }
}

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

function categoryPhoto(cat: StoreCategory, items: Item[]) {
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
  const { lines, subtotal } = useCart()
  const [cartOpen, setCartOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('destacado')
  const catalogRef = useRef<HTMLElement>(null)
  const params = useSearchParams()

  const { categories, items } = useMemo(() => buildCatalog(rows), [rows])
  const cartCount = lines.reduce((n, l) => n + l.quantity, 0)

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
  function navigate(next: { cat?: string | null; tipo?: string | null; precio?: number | null }) {
    const q = new URLSearchParams()
    if (next.cat) q.set('cat', next.cat)
    if (next.tipo) q.set('tipo', next.tipo)
    if (next.precio) q.set('precio', String(next.precio))
    const qs = q.toString()
    window.history.pushState(null, '', qs ? `/?${qs}` : '/')
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function clearFilters() {
    setQuery('')
    navigate({})
  }

  const cat = activeCategory?.slug
  const tipo = activeType ? slugify(activeType) : null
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
                  key={`${cat ?? ''}|${tipo ?? ''}|${activePrice ?? ''}|${search}|${sort}`}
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

      {cartCount > 0 && !cartOpen ? (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page px-4 pt-3 sm:hidden">
          <button type="button" onClick={() => setCartOpen(true)} className="btn btn-primary w-full justify-between">
            <span>
              Ver carrito ({cartCount})
            </span>
            <span className="tabular-nums">{formatMoneyArs(subtotal)}</span>
          </button>
        </div>
      ) : null}

      <StoreCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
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

function ProductGrid({ items }: { items: Item[] }) {
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [lightbox, setLightbox] = useState<ProductLightboxPayload | null>(null)
  const remaining = items.length - limit

  function openPhotos({ product: p, category }: Item) {
    const imagePaths = collectProductImagePaths(p)
    if (imagePaths.length === 0) return
    setLightbox({
      id: p.id,
      name: p.name,
      description: p.description,
      price: Number(p.price),
      imagePaths,
      focusLower: productLightboxFocusLowerForCategory(category.name),
    })
  }

  return (
    <>
      <ProductImageLightbox
        open={lightbox != null}
        payload={lightbox}
        onClose={() => setLightbox(null)}
        portalToBody
      />
      <ul className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
        {items.slice(0, limit).map((it) => (
          <li key={it.product.id} className="min-w-0">
            <StoreProductCard
              product={it.product}
              category={it.category}
              onOpenPhotos={() => openPhotos(it)}
            />
          </li>
        ))}
      </ul>
      {remaining > 0 ? (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setLimit((n) => n + PAGE_SIZE)} className="btn btn-primary px-8">
            Ver más productos ({remaining})
          </button>
        </div>
      ) : null}
    </>
  )
}
