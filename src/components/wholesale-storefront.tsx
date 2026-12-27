'use client'

import { useWholesaleCart } from '@/context/wholesale-cart-context'
import { getProductImageUrl } from '@/lib/publicUrl'
import { agTheme, formatWholesalePrice } from '@/lib/wholesale-brand'
import {
  WHOLESALE_CATEGORY_TREE,
  WHOLESALE_QUICK_CATEGORIES,
  categoryDisplayLabel,
  findCategoryBySlug,
  type WholesaleCategoryNode,
} from '@/lib/wholesale-categories'
import {
  WHOLESALE_SORT_OPTIONS,
  type WholesaleSort,
} from '@/lib/wholesale-tags'
import type { PublicWholesaleProduct, WholesaleCategorySummary } from '@/types/wholesale'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from 'react'

const PAGE_SIZE = 12

type Facets = {
  colors: { label: string; count: number }[]
  materials: { label: string; count: number }[]
  priceMin: number
  priceMax: number
  total: number
}

type Props = {
  categories: WholesaleCategorySummary[]
  totalProducts: number
}

function countForNode(node: WholesaleCategoryNode, counts: Map<string, number>): number {
  let n = 0
  for (const db of node.dbNames) n += counts.get(db) ?? 0
  if (node.children?.length) {
    for (const ch of node.children) n += countForNode(ch, counts)
  }
  return n
}

function buildQueryString(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v) sp.set(k, v)
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}

function SidebarContent({
  cat,
  totalProducts,
  countsMap,
  expandedCats,
  toggleCatExpand,
  navigate,
  filterPanelProps,
}: {
  cat: string
  totalProducts: number
  countsMap: Map<string, number>
  expandedCats: Set<string>
  toggleCatExpand: (slug: string) => void
  navigate: (updates: Record<string, string | undefined>) => void
  filterPanelProps: ComponentProps<typeof WholesaleFiltersPanel>
}) {
  return (
    <div className={agTheme.sidebar}>
      <section>
        <h2 className={agTheme.filterTitle}>Categorías</h2>
        <ul className="space-y-0.5">
          <li>
            <button
              type="button"
              onClick={() =>
                navigate({ cat: 'productos', color: undefined, material: undefined })
              }
              className={`${agTheme.filterItem} ${cat === 'productos' || cat === 'todos' ? agTheme.filterItemActive : ''}`}
            >
              Todos los productos{' '}
              <span className={agTheme.filterCount}>({totalProducts})</span>
            </button>
          </li>
          {WHOLESALE_CATEGORY_TREE.map((node) => (
            <CategoryNavItem
              key={node.slug}
              node={node}
              activeSlug={cat}
              count={countForNode(node, countsMap)}
              expanded={expandedCats.has(node.slug)}
              onToggle={() => toggleCatExpand(node.slug)}
              onSelect={(slug) =>
                navigate({ cat: slug, color: undefined, material: undefined })
              }
              countsMap={countsMap}
            />
          ))}
        </ul>
      </section>
      <WholesaleFiltersPanel {...filterPanelProps} />
    </div>
  )
}

export function WholesaleStorefront({ categories, totalProducts }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const cat = searchParams.get('cat') ?? 'productos'
  const sort = (searchParams.get('sort') as WholesaleSort) || 'best_selling'
  const color = searchParams.get('color') ?? ''
  const material = searchParams.get('material') ?? ''
  const q = searchParams.get('q') ?? ''
  const min = searchParams.get('min') ?? ''
  const max = searchParams.get('max') ?? ''

  const [searchInput, setSearchInput] = useState(q)
  const [priceMinInput, setPriceMinInput] = useState(min)
  const [priceMaxInput, setPriceMaxInput] = useState(max)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [expandedCats, setExpandedCats] = useState<Set<string>>(
    () => new Set(['aros', 'corona', 'acero-quirurgico', 'bronce']),
  )

  useEffect(() => setSearchInput(q), [q])
  useEffect(() => setPriceMinInput(min), [min])
  useEffect(() => setPriceMaxInput(max), [max])

  useEffect(() => {
    if (!filtersOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [filtersOpen])

  const countsMap = useMemo(
    () => new Map(categories.map((c) => [c.name, c.count])),
    [categories],
  )

  const activeCategory = findCategoryBySlug(cat)
  const categoryTitle =
    cat === 'productos' || cat === 'todos'
      ? 'PRODUCTOS'
      : (activeCategory ? categoryDisplayLabel(activeCategory) : cat.toUpperCase())

  function navigate(updates: Record<string, string | undefined>) {
    const next = {
      cat: cat === 'productos' ? undefined : cat,
      sort: sort === 'best_selling' ? undefined : sort,
      color: color || undefined,
      material: material || undefined,
      q: q || undefined,
      min: min || undefined,
      max: max || undefined,
      ...updates,
    }
    router.push(`/por-mayor${buildQueryString(next)}`, { scroll: false })
  }

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (searchInput.trim() !== q) navigate({ q: searchInput.trim() || undefined })
    }, 350)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  function toggleCatExpand(slug: string) {
    setExpandedCats((prev) => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  const hasActiveFilters = Boolean(color || material || min || max)

  const filterPanelProps = {
    cat,
    q,
    color,
    material,
    min,
    max,
    priceMinInput,
    priceMaxInput,
    onPriceMinChange: setPriceMinInput,
    onPriceMaxChange: setPriceMaxInput,
    onApplyPrice: () => {
      navigate({
        min: priceMinInput || undefined,
        max: priceMaxInput || undefined,
      })
      setFiltersOpen(false)
    },
    onColor: (c: string) => {
      navigate({ color: color === c ? undefined : c })
    },
    onMaterial: (m: string) => {
      navigate({ material: material === m ? undefined : m })
    },
    onClearFilters: () => {
      navigate({ color: undefined, material: undefined, min: undefined, max: undefined })
    },
    hasActiveFilters,
  }

  const sidebarProps = {
    cat,
    totalProducts,
    countsMap,
    expandedCats,
    toggleCatExpand,
    navigate: (updates: Record<string, string | undefined>) => {
      navigate(updates)
      setFiltersOpen(false)
    },
    filterPanelProps,
  }

  return (
    <div className="pb-6 sm:pb-8">
      <nav className={agTheme.breadcrumb} aria-label="Breadcrumb">
        <Link href="/por-mayor" className={agTheme.breadcrumbLink}>
          Inicio
        </Link>
        {' — '}
        <span className="text-neutral-700">{categoryTitle}</span>
      </nav>

      <h1 className={agTheme.pageTitle}>{categoryTitle}</h1>

      <div className={agTheme.categoryPills}>
        {WHOLESALE_QUICK_CATEGORIES.map((slug) => {
          const node = findCategoryBySlug(slug)
          if (!node) return null
          const active = cat === slug
          return (
            <button
              key={slug}
              type="button"
              onClick={() => navigate({ cat: slug, color: undefined, material: undefined })}
              className={`${agTheme.categoryPill} ${active ? agTheme.categoryPillActive : ''}`}
            >
              {categoryDisplayLabel(node)}
            </button>
          )
        })}
      </div>

      {hasActiveFilters && (
        <div className={agTheme.activeFilterBar}>
          {color && (
            <button
              type="button"
              className={agTheme.activeFilterChip}
              onClick={() => navigate({ color: undefined })}
            >
              Color: {color} ×
            </button>
          )}
          {material && (
            <button
              type="button"
              className={agTheme.activeFilterChip}
              onClick={() => navigate({ material: undefined })}
            >
              {material} ×
            </button>
          )}
          {(min || max) && (
            <button
              type="button"
              className={agTheme.activeFilterChip}
              onClick={() => navigate({ min: undefined, max: undefined })}
            >
              Precio ×
            </button>
          )}
        </div>
      )}

      <div className={agTheme.toolbar}>
        <input
          type="search"
          placeholder="Buscar producto…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className={`${agTheme.input} ${agTheme.toolbarSearch}`}
        />
        <div className={agTheme.toolbarActions}>
          <select
            value={sort}
            onChange={(e) => navigate({ sort: e.target.value as WholesaleSort })}
            className={`${agTheme.select} ${agTheme.toolbarSelect}`}
            aria-label="Ordenar por"
          >
            {WHOLESALE_SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`${agTheme.btnFilter} ${agTheme.toolbarFilterBtn}`}
            onClick={() => setFiltersOpen(true)}
          >
            Filtrar
          </button>
        </div>
      </div>

      <div className={agTheme.layout}>
        <aside className={agTheme.sidebarDesktop}>
          <div className={agTheme.sidebarSticky}>
            <SidebarContent {...sidebarProps} navigate={navigate} />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <WholesaleResultCount
            cat={cat}
            q={q}
            color={color}
            material={material}
            min={min}
            max={max}
            sort={sort}
          />
          <WholesaleProductGrid
            cat={cat}
            sort={sort}
            color={color}
            material={material}
            q={q}
            min={min}
            max={max}
          />
        </div>
      </div>

      {filtersOpen && (
        <>
          <button
            type="button"
            className={agTheme.filterDrawerBackdrop}
            aria-label="Cerrar filtros"
            onClick={() => setFiltersOpen(false)}
          />
          <aside className={agTheme.filterDrawerPanel} aria-label="Filtros">
            <div className={agTheme.filterDrawerHeader}>
              <span className="text-sm font-semibold text-neutral-900">Filtrar</span>
              <button
                type="button"
                className="wholesale-touch-target px-2 text-xs uppercase tracking-wider text-neutral-500"
                onClick={() => setFiltersOpen(false)}
              >
                Cerrar
              </button>
            </div>
            <div className={agTheme.filterDrawerBody}>
              <SidebarContent {...sidebarProps} />
            </div>
            <div className={agTheme.filterDrawerFooter}>
              <button type="button" className={agTheme.btnApply} onClick={() => setFiltersOpen(false)}>
                Ver resultados
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  )
}

function CategoryNavItem({
  node,
  activeSlug,
  count,
  expanded,
  onToggle,
  onSelect,
  countsMap,
  depth = 0,
}: {
  node: WholesaleCategoryNode
  activeSlug: string
  count: number
  expanded: boolean
  onToggle: () => void
  onSelect: (slug: string) => void
  countsMap: Map<string, number>
  depth?: number
}) {
  const hasChildren = (node.children?.length ?? 0) > 0
  const active = activeSlug === node.slug
  const label = categoryDisplayLabel(node)

  return (
    <li>
      <div className="flex items-center gap-0.5" style={{ paddingLeft: depth * 10 }}>
        {hasChildren ? (
          <button
            type="button"
            aria-label={expanded ? 'Contraer' : 'Expandir'}
            onClick={onToggle}
            className="wholesale-touch-target shrink-0 px-1 text-neutral-400 hover:text-neutral-700"
          >
            {expanded ? '▾' : '▸'}
          </button>
        ) : (
          <span className="w-4 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onSelect(node.slug)}
          className={`min-w-0 flex-1 py-1 text-left sm:py-0.5 ${active ? agTheme.filterItemActive : agTheme.filterItem}`}
        >
          {label}
          {count > 0 && <span className={agTheme.filterCount}> ({count})</span>}
        </button>
      </div>
      {hasChildren && expanded && (
        <ul className="mt-0.5 space-y-0.5">
          {node.children!.map((ch) => (
            <CategoryNavItem
              key={ch.slug}
              node={ch}
              activeSlug={activeSlug}
              count={countForNode(ch, countsMap)}
              expanded={false}
              onToggle={() => {}}
              onSelect={onSelect}
              countsMap={countsMap}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

function WholesaleFiltersPanel({
  cat,
  q,
  color,
  material,
  min,
  max,
  priceMinInput,
  priceMaxInput,
  onPriceMinChange,
  onPriceMaxChange,
  onApplyPrice,
  onColor,
  onMaterial,
  onClearFilters,
  hasActiveFilters,
}: {
  cat: string
  q: string
  color: string
  material: string
  min: string
  max: string
  priceMinInput: string
  priceMaxInput: string
  onPriceMinChange: (v: string) => void
  onPriceMaxChange: (v: string) => void
  onApplyPrice: () => void
  onColor: (c: string) => void
  onMaterial: (m: string) => void
  onClearFilters: () => void
  hasActiveFilters: boolean
}) {
  const [facets, setFacets] = useState<Facets | null>(null)
  const [loading, setLoading] = useState(true)
  const [colorsExpanded, setColorsExpanded] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const params = new URLSearchParams()
    if (cat && cat !== 'productos' && cat !== 'todos') params.set('cat', cat)
    if (q) params.set('q', q)
    if (color) params.set('color', color)
    if (material) params.set('material', material)
    if (min) params.set('min', min)
    if (max) params.set('max', max)

    void fetch(`/api/wholesale/facets?${params}`)
      .then((r) => r.json())
      .then((js: Facets) => {
        if (!cancelled) setFacets(js)
      })
      .catch(() => {
        if (!cancelled) setFacets(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [cat, q, color, material, min, max])

  const visibleColors = colorsExpanded ? facets?.colors : facets?.colors?.slice(0, 10)

  return (
    <>
      {hasActiveFilters && (
        <button type="button" onClick={onClearFilters} className={`${agTheme.btnFilter} w-full text-center`}>
          Limpiar filtros
        </button>
      )}

      <section>
        <h3 className={agTheme.filterTitle}>Color</h3>
        {loading ? (
          <p className="text-xs text-neutral-400">Cargando…</p>
        ) : visibleColors?.length ? (
          <ul className="space-y-0.5">
            {visibleColors.map((c) => (
              <li key={c.label}>
                <button
                  type="button"
                  onClick={() => onColor(c.label)}
                  className={`${agTheme.filterItem} ${color === c.label ? agTheme.filterItemActive : ''}`}
                >
                  {c.label} <span className={agTheme.filterCount}>({c.count})</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-neutral-400">Sin opciones</p>
        )}
        {(facets?.colors?.length ?? 0) > 10 && (
          <button
            type="button"
            className="mt-2 text-xs text-neutral-600 underline hover:text-neutral-900"
            onClick={() => setColorsExpanded((v) => !v)}
          >
            {colorsExpanded ? 'Ver menos' : 'Ver todos'}
          </button>
        )}
      </section>

      {facets?.materials?.length ? (
        <section>
          <h3 className={agTheme.filterTitle}>Material</h3>
          <ul className="space-y-0.5">
            {facets.materials.map((m) => (
              <li key={m.label}>
                <button
                  type="button"
                  onClick={() => onMaterial(m.label)}
                  className={`${agTheme.filterItem} ${material === m.label ? agTheme.filterItemActive : ''}`}
                >
                  {m.label} <span className={agTheme.filterCount}>({m.count})</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h3 className={agTheme.filterTitle}>Precio</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            placeholder="Desde"
            value={priceMinInput}
            onChange={(e) => onPriceMinChange(e.target.value)}
            className={`${agTheme.input} text-xs sm:text-sm`}
          />
          <span className="shrink-0 text-neutral-400">—</span>
          <input
            type="number"
            inputMode="decimal"
            placeholder="Hasta"
            value={priceMaxInput}
            onChange={(e) => onPriceMaxChange(e.target.value)}
            className={`${agTheme.input} text-xs sm:text-sm`}
          />
        </div>
        <button type="button" onClick={onApplyPrice} className={agTheme.btnApply}>
          Aplicar
        </button>
        {facets && facets.priceMax > 0 && (
          <p className="mt-2 text-[10px] text-neutral-400">
            {formatWholesalePrice(facets.priceMin)} — {formatWholesalePrice(facets.priceMax)}
          </p>
        )}
      </section>
    </>
  )
}

function WholesaleResultCount({
  cat,
  q,
  color,
  material,
  min,
  max,
  sort,
}: {
  cat: string
  q: string
  color: string
  material: string
  min: string
  max: string
  sort: WholesaleSort
}) {
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    const params = new URLSearchParams({ limit: '1', offset: '0', sort })
    if (cat && cat !== 'productos' && cat !== 'todos') params.set('cat', cat)
    if (q) params.set('q', q)
    if (color) params.set('color', color)
    if (material) params.set('material', material)
    if (min) params.set('min', min)
    if (max) params.set('max', max)
    void fetch(`/api/wholesale/products?${params}`)
      .then((r) => r.json())
      .then((js: { total?: number }) => setTotal(js.total ?? 0))
      .catch(() => setTotal(null))
  }, [cat, q, color, material, min, max, sort])

  if (total == null) return <p className="mb-3 text-xs text-neutral-400 sm:mb-4">Cargando…</p>
  return <p className="mb-3 text-xs text-neutral-500 sm:mb-4">{total} productos</p>
}

function WholesaleProductGrid({
  cat,
  sort,
  color,
  material,
  q,
  min,
  max,
}: {
  cat: string
  sort: WholesaleSort
  color: string
  material: string
  q: string
  min: string
  max: string
}) {
  const [items, setItems] = useState<PublicWholesaleProduct[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const buildParams = useCallback(
    (offset: number) => {
      const params = new URLSearchParams({
        offset: String(offset),
        limit: String(PAGE_SIZE),
        sort,
      })
      if (cat && cat !== 'productos' && cat !== 'todos') params.set('cat', cat)
      if (q) params.set('q', q)
      if (color) params.set('color', color)
      if (material) params.set('material', material)
      if (min) params.set('min', min)
      if (max) params.set('max', max)
      return params
    },
    [cat, sort, color, material, q, min, max],
  )

  const load = useCallback(
    async (offset: number, append: boolean) => {
      const res = await fetch(`/api/wholesale/products?${buildParams(offset)}`)
      const js = (await res.json()) as {
        error?: string
        items?: PublicWholesaleProduct[]
        total?: number
      }
      if (!res.ok) throw new Error(js.error ?? 'Error al cargar')
      setTotal(js.total ?? 0)
      const next = js.items ?? []
      setItems((prev) => (append ? [...prev, ...next] : next))
    },
    [buildParams],
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setItems([])
    void load(0, false)
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [load])

  async function loadMore() {
    setLoadingMore(true)
    try {
      await load(items.length, true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    } finally {
      setLoadingMore(false)
    }
  }

  if (loading) {
    return <p className="py-12 text-center text-sm text-neutral-400 sm:py-16">Cargando productos…</p>
  }
  if (error) {
    return (
      <p className="py-8 text-center text-sm text-red-600" role="alert">
        {error}
      </p>
    )
  }
  if (items.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-neutral-500 sm:py-16">
        No hay productos con estos filtros.
      </p>
    )
  }

  const remaining = total - items.length

  return (
    <div className="space-y-6 sm:space-y-8">
      <ul className={agTheme.productGrid}>
        {items.map((p) => (
          <WholesaleProductCard key={p.id} product={p} />
        ))}
      </ul>
      {remaining > 0 && (
        <div className="flex justify-center px-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            className={agTheme.btnLoadMore}
          >
            {loadingMore ? 'Cargando…' : `Ver más (${remaining})`}
          </button>
        </div>
      )}
    </div>
  )
}

function WholesaleProductCard({ product: p }: { product: PublicWholesaleProduct }) {
  const img = getProductImageUrl(p.image_path, 'card')
  const colorCount = p.color_tags?.length ?? 0
  const colorHint = colorCount > 1 ? `${colorCount} colores` : colorCount === 1 ? '1 color' : null
  const { addLine } = useWholesaleCart()

  function agregarAlCarrito() {
    void fetch('/api/wholesale/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id }),
    }).catch(() => {})
    addLine({
      productId: p.id,
      name: p.name,
      unitPrice: p.sell_price,
      imagePath: p.image_path,
      categoryName: p.category_name || 'Otros',
    })
  }

  return (
    <li className={agTheme.card}>
      <div className={agTheme.cardImageWrap}>
        <span className={agTheme.cardBadge}>Envío gratis</span>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={p.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-1.5 transition duration-300 group-hover:scale-[1.02] xs:p-2"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-neutral-300">Sin imagen</div>
        )}
        {colorHint && <span className={agTheme.cardColorsBadge}>{colorHint}</span>}
        <div className={agTheme.cardOverlay}>
          <button type="button" onClick={agregarAlCarrito} className={agTheme.btnComprarOverlay}>
            Agregar
          </button>
        </div>
      </div>

      <div className={agTheme.cardBody}>
        {colorHint && colorCount > 1 && (
          <button
            type="button"
            onClick={agregarAlCarrito}
            className="mb-0.5 text-[10px] text-neutral-500 underline-offset-2 hover:text-neutral-800 hover:underline"
          >
            Ver más colores
          </button>
        )}
        <h3 className={agTheme.cardTitle}>{p.name}</h3>
        {p.color_tags?.length > 0 && (
          <p className={agTheme.cardMeta}>
            Color: {p.color_tags.slice(0, 3).join(' ')}
            {p.color_tags.length > 3 ? '…' : ''}
          </p>
        )}
        <p className={agTheme.cardPrice}>{formatWholesalePrice(p.sell_price)}</p>
        <button type="button" onClick={agregarAlCarrito} className={`${agTheme.btnComprar} mt-2`}>
          Agregar al carrito
        </button>
      </div>
    </li>
  )
}
