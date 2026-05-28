'use client'

import {
  ProductImageLightbox,
  productLightboxFocusLowerForCategory,
  type ProductLightboxPayload,
} from '@/components/product-image-lightbox'
import { createClient } from '@/lib/supabase/browser'
import { formatMoneyArs, upperCategoryLabel } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getPublicUrlFromPath } from '@/lib/publicUrl'
import {
  countProductsInCategoryView,
  countProductsInSub,
  filterNeverSoldCatalog,
  filterStockTreeBySearch,
  sortCatalogStorefrontActive,
  type CategoryView,
} from '@/lib/stock-catalog-view'
import {
  storeCatalogFrameCategoryClass,
  storeCatalogFrameSubClass,
  storeCatalogFrameSubsubClass,
} from '@/lib/store-theme'
import type { CategoryRow, ProductRow } from '@/types/catalog'
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'

const chevron = () => (
  <svg
    className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 ease-out group-open:rotate-180"
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden
  >
    <path d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" />
  </svg>
)

const storeAccordionCountBadgeBase =
  'inline-flex min-h-[1.375rem] min-w-[1.375rem] shrink-0 items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums leading-none'
const storeAccordionCountCategory = `${storeAccordionCountBadgeBase} border-rose-800/55 bg-rose-950/70 text-rose-50 shadow-sm shadow-black/20`
const storeAccordionCountSub = `${storeAccordionCountBadgeBase} border-zinc-500/75 bg-zinc-950/85 text-zinc-100 shadow-sm shadow-black/15`
const storeAccordionCountSubsub = `${storeAccordionCountBadgeBase} border-rose-800/55 bg-black/35 text-rose-50 shadow-sm shadow-rose-950/20`

const summaryCategory =
  'catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 border-b border-rose-900/30 bg-gradient-to-r from-rose-950/40 to-zinc-900/40 px-3 py-2.5 transition hover:from-rose-900/45 hover:to-zinc-800/50'
const summarySub =
  'catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 border-b border-zinc-800/60 bg-zinc-900/50 px-3 py-2 transition hover:bg-zinc-800/60'
const summarySubsub =
  'catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 border-b border-rose-900/25 bg-rose-950/25 px-2.5 py-2 transition hover:bg-rose-950/40'

const treeFrameClass = storeCatalogFrameSubClass.replace('overflow-hidden', 'overflow-visible')

function LowDemandProductCard({
  product,
  onOpenPhotos,
}: {
  product: ProductRow
  onOpenPhotos: () => void
}) {
  const paths = collectProductImagePaths(product)
  const thumbUrl = paths[0] ? getPublicUrlFromPath(paths[0]) : null
  const variants = (product.variants ?? []).filter((v) => v.active !== false)

  return (
    <article className="overflow-hidden rounded-xl border border-amber-800/35 bg-zinc-950/50 shadow-md ring-1 ring-amber-900/25">
      <div className="flex gap-3 p-3">
        {thumbUrl ? (
          <button
            type="button"
            onClick={onOpenPhotos}
            className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-800 ring-zinc-600 transition hover:ring-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            aria-label={`Ver fotos de ${product.name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbUrl} alt="" className="h-full w-full object-cover" />
            {paths.length > 1 ? (
              <span className="absolute bottom-1 right-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-zinc-200">
                +{paths.length - 1}
              </span>
            ) : null}
          </button>
        ) : (
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-[10px] text-zinc-500">
            sin foto
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug text-zinc-100">{product.name}</h3>
          <p className="mt-1 text-xs text-amber-200/90">
            Sin ventas registradas ·{' '}
            <span className="font-semibold">{formatMoneyArs(Number(product.price))}</span>
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Stock:{' '}
            <span className="font-semibold text-zinc-200">
              {variants.length > 0
                ? variants.reduce((s, v) => s + v.stock_quantity, 0)
                : product.stock_quantity}
            </span>
          </p>
          {variants.length > 0 ? (
            <p className="mt-1 text-[10px] text-zinc-500">
              Talles: {variants.map((v) => v.size_label).join(', ')}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  )
}

function LowDemandProductGrid({
  products,
  onOpenPhotos,
}: {
  products: ProductRow[]
  onOpenPhotos: (product: ProductRow) => void
}) {
  return (
    <ul className="grid list-none gap-4 sm:grid-cols-2">
      {products.map((p) => (
        <li key={p.id} className="list-none">
          <LowDemandProductCard product={p} onOpenPhotos={() => onOpenPhotos(p)} />
        </li>
      ))}
    </ul>
  )
}

export function StockLowDemandPanel({
  categories,
  collapseTick = 0,
  expandTick = 0,
  bulkLockRef,
  onUserOpenedPanel,
}: {
  categories: CategoryRow[]
  collapseTick?: number
  expandTick?: number
  bulkLockRef?: MutableRefObject<boolean>
  onUserOpenedPanel?: () => void
}) {
  const [soldIds, setSoldIds] = useState<Set<string> | null>(null)
  const [loadErr, setLoadErr] = useState('')
  const [q, setQ] = useState('')
  const [lightbox, setLightbox] = useState<ProductLightboxPayload | null>(null)
  const treeRootRef = useRef<HTMLDivElement>(null)

  const loadSoldIds = useCallback(async () => {
    setLoadErr('')
    const sb = createClient()
    const { data, error } = await sb.from('in_person_sale_lines').select('product_id')
    if (error) {
      setLoadErr(error.message)
      setSoldIds(new Set())
      return
    }
    const ids = new Set<string>()
    for (const row of data ?? []) {
      if (row.product_id) ids.add(row.product_id)
    }
    setSoldIds(ids)
  }, [])

  useEffect(() => {
    void loadSoldIds()
  }, [loadSoldIds])

  const neverSoldTree = useMemo(() => {
    if (!soldIds) return []
    const active = sortCatalogStorefrontActive(categories)
    return filterNeverSoldCatalog(active, soldIds)
  }, [categories, soldIds])

  const visibleTree = useMemo(
    () => filterStockTreeBySearch(neverSoldTree, q),
    [neverSoldTree, q],
  )

  const totalNeverSold = useMemo(
    () => countProductsInCategoryView(neverSoldTree),
    [neverSoldTree],
  )

  useEffect(() => {
    if (collapseTick === 0) return
    treeRootRef.current?.querySelectorAll('details[data-stock-branch]').forEach((el) => {
      ;(el as HTMLDetailsElement).open = false
    })
  }, [collapseTick])

  useEffect(() => {
    if (expandTick === 0) return
    treeRootRef.current?.querySelectorAll('details[data-stock-branch]').forEach((el) => {
      ;(el as HTMLDetailsElement).open = true
    })
  }, [expandTick])

  function panelToggle(e: React.SyntheticEvent<HTMLDetailsElement>) {
    if (!onUserOpenedPanel || !bulkLockRef) return
    if (e.currentTarget.open && !bulkLockRef.current) onUserOpenedPanel()
  }

  const openPhotos = useCallback((product: ProductRow, categoryName: string) => {
    const paths = collectProductImagePaths(product)
    if (paths.length === 0) return
    setLightbox({
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      imagePaths: paths,
      focusLower: productLightboxFocusLowerForCategory(categoryName),
    })
  }, [])

  return (
    <section className={`${storeCatalogFrameSubClass} p-4`}>
      <ProductImageLightbox
        open={lightbox != null}
        payload={lightbox}
        onClose={() => setLightbox(null)}
        portalToBody
        allowDownload
      />

      <h2 className="text-lg font-semibold text-amber-100">Baja demanda</h2>
      <p className="mt-1 text-xs text-white">
        Productos activos del catálogo que{' '}
        <span className="font-semibold text-amber-200">nunca</span> aparecieron en una venta en
        persona. Misma organización que la tienda.
      </p>

      {loadErr ? <p className="mt-2 text-xs text-rose-400">{loadErr}</p> : null}

      {soldIds === null ? (
        <p className="mt-4 text-sm text-zinc-400">Cargando historial de ventas…</p>
      ) : (
        <>
          <p className="mt-3 text-sm text-zinc-200">
            <span className="font-semibold text-amber-200">{totalNeverSold}</span> producto
            {totalNeverSold === 1 ? '' : 's'} sin ventas
          </p>

          <details
            data-stock-low-demand-panel
            open
            onToggle={panelToggle}
            className="group mt-4 overflow-visible rounded-lg border border-zinc-800 bg-zinc-950/30 open:shadow-sm"
          >
            <summary className="catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-lg border-b border-zinc-800 bg-zinc-950/60 px-3 py-2.5 text-sm font-medium text-zinc-200">
              <span>Catálogo sin ventas</span>
              {chevron()}
            </summary>
            <div className="p-3">
              <label htmlFor="stock-low-demand-search" className="sr-only">
                Buscar producto
              </label>
              <input
                id="stock-low-demand-search"
                name="stock_low_demand_search"
                type="search"
                autoComplete="off"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre o rubro…"
                className="w-full rounded-lg border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-600/50 focus:outline-none focus:ring-1 focus:ring-amber-800/40"
              />
            </div>
          </details>

          <div className={`mt-3 ${treeFrameClass}`}>
            <div ref={treeRootRef} className="overflow-x-visible p-3 pb-4">
              {visibleTree.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-zinc-500">
                  {neverSoldTree.length === 0
                    ? 'Todos los productos activos tienen al menos una venta registrada.'
                    : 'Ningún producto coincide con la búsqueda.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {visibleTree.map((cat) => (
                    <CategoryBranch
                      key={cat.id}
                      cat={cat}
                      onOpenPhotos={openPhotos}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function CategoryBranch({
  cat,
  onOpenPhotos,
}: {
  cat: CategoryView
  onOpenPhotos: (product: ProductRow, categoryName: string) => void
}) {
  const catProductCount = cat.subcategories.reduce((n, s) => n + countProductsInSub(s), 0)

  return (
    <details data-stock-branch className={storeCatalogFrameCategoryClass}>
      <summary className={summaryCategory}>
        <span className="min-w-0 text-left">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-300/90">
            Categoría
          </span>
          <span className="mt-0.5 block truncate text-base font-semibold text-rose-50">
            {upperCategoryLabel(cat.name)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {catProductCount > 0 ? (
            <span className={storeAccordionCountCategory} title={`${catProductCount} productos`}>
              {catProductCount}
            </span>
          ) : null}
          {chevron()}
        </span>
      </summary>
      <div className="space-y-2 border-t border-rose-900/20 bg-zinc-950/30 px-2 py-3">
        {cat.subcategories.map((sub) => {
          const nSub = countProductsInSub(sub)
          return (
            <details
              key={sub.id}
              data-stock-branch
              className={storeCatalogFrameSubClass.replace('overflow-hidden', 'overflow-visible')}
            >
              <summary className={summarySub}>
                <span className="min-w-0 text-left">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                    Subcategoría
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-medium text-zinc-100">
                    {upperCategoryLabel(sub.name)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {nSub > 0 ? (
                    <span className={storeAccordionCountSub} title={`${nSub} productos`}>
                      {nSub}
                    </span>
                  ) : null}
                  {chevron()}
                </span>
              </summary>
              <div className="space-y-4 border-t border-zinc-800/50 bg-zinc-950/40 px-2 py-3 sm:px-3">
                {sub.products.length > 0 ? (
                  <LowDemandProductGrid
                    products={sub.products}
                    onOpenPhotos={(p) => onOpenPhotos(p, cat.name)}
                  />
                ) : null}
                {(sub.subsubcategorias ?? []).map((ss) => (
                  <details
                    key={ss.id}
                    data-stock-branch
                    className={storeCatalogFrameSubsubClass.replace(
                      'overflow-hidden',
                      'overflow-visible',
                    )}
                  >
                    <summary className={summarySubsub}>
                      <span className="min-w-0 text-left">
                        <span className="text-[9px] font-semibold uppercase tracking-wide text-rose-400/85">
                          Sub-sub
                        </span>
                        <span className="mt-0.5 block truncate text-xs font-medium text-rose-100">
                          {upperCategoryLabel(ss.name)}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {ss.products.length > 0 ? (
                          <span className={storeAccordionCountSubsub}>{ss.products.length}</span>
                        ) : null}
                        {chevron()}
                      </span>
                    </summary>
                    <div className="overflow-visible border-t border-rose-900/20 bg-zinc-950/25 px-2 py-3 pb-5 sm:px-3">
                      <LowDemandProductGrid
                        products={ss.products}
                        onOpenPhotos={(p) => onOpenPhotos(p, cat.name)}
                      />
                    </div>
                  </details>
                ))}
              </div>
            </details>
          )
        })}
      </div>
    </details>
  )
}
