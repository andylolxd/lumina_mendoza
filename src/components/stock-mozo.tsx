'use client'

import { createClient } from '@/lib/supabase/browser'
import { formatCatalogPath } from '@/lib/catalog-tree'
import { formatMoneyArs, upperCategoryLabel } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { getProductImageUrl } from '@/lib/publicUrl'
import { ProductImageLightbox, type ProductLightboxPayload } from '@/components/product-image-lightbox'
import {
  storeCatalogFrameCategoryClass,
  storeCatalogFrameSubClass,
  storeCatalogFrameSubsubClass,
} from '@/lib/store-theme'
import type { CategoryRow, ProductRow, SubcategoryRow, SubsubcategoriaRow } from '@/types/catalog'
import { LazyDetailsBranch } from '@/components/lazy-details-branch'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** En venta en persona no recortar controles (+/−) dentro de acordeones anidados en móvil. */
const stockMozoFrameSubClass = storeCatalogFrameSubClass.replace(
  'overflow-hidden',
  'overflow-visible',
)
const stockMozoFrameSubsubClass = storeCatalogFrameSubsubClass.replace(
  'overflow-hidden',
  'overflow-visible',
)
/** Árbol de rubros aparte del buscador para no comprimir categorías al expandir. */
const stockMozoCatalogTreeFrameClass = storeCatalogFrameSubClass.replace(
  'overflow-hidden',
  'overflow-visible',
)

export type MozoProduct = {
  id: string
  name: string
  price: number
  stock_quantity: number
  image_path: string | null
  pathLabel: string
}

type BasketLine = {
  product: MozoProduct
  qty: number
  variantId: string | null
  variantLabel: string | null
}

function basketLineKey(productId: string, variantId: string | null): string {
  return variantId ? `${productId}:${variantId}` : productId
}

function listedVariants(product: ProductRow) {
  return [...(product.variants ?? [])]
    .filter((v) => v.active !== false)
    .sort((a, b) => a.sort_order - b.sort_order)
}

function sortByOrder<T extends { sort_order: number }>(arr: T[] | null | undefined): T[] {
  return [...(arr ?? [])].sort((a, b) => a.sort_order - b.sort_order)
}

type CategoryView = Omit<CategoryRow, 'subcategories'> & {
  subcategories: SubcategoryRow[]
}

/** Igual que la tienda: solo productos `active`; sin ramas vacías. */
function sortCatalogLikeStore(categories: CategoryRow[]): CategoryView[] {
  return sortByOrder(categories)
    .map((c) => ({
      ...c,
      subcategories: sortByOrder(c.subcategories ?? [])
        .map((s) => ({
          ...s,
          products: sortByOrder((s.products ?? []).filter((p) => p.active)),
          subsubcategorias: sortByOrder(s.subsubcategorias ?? [])
            .map((ss) => ({
              ...ss,
              products: sortByOrder((ss.products ?? []).filter((p) => p.active)),
            }))
            .filter((ss) => ss.products.length > 0),
        }))
        .filter((s) => s.products.length > 0 || s.subsubcategorias.length > 0),
    }))
    .filter((c) => c.subcategories.length > 0)
}

function productMatchesQuery(p: ProductRow, pathLabel: string, q: string): boolean {
  const s = q.trim().toLowerCase()
  if (!s) return true
  return p.name.toLowerCase().includes(s) || pathLabel.toLowerCase().includes(s)
}

function filterStockTree(cats: CategoryView[], q: string): CategoryView[] {
  const s = q.trim().toLowerCase()
  if (!s) return cats
  const out: CategoryView[] = []
  for (const c of cats) {
    const subs: SubcategoryRow[] = []
    for (const sub of c.subcategories) {
      const pathDirect = formatCatalogPath([c.name, sub.name, null])
      const direct = sub.products.filter((p) => productMatchesQuery(p, pathDirect, s))
      const ssOut: SubsubcategoriaRow[] = []
      for (const ss of sub.subsubcategorias ?? []) {
        const pathSs = formatCatalogPath([c.name, sub.name, ss.name])
        const prods = ss.products.filter((p) => productMatchesQuery(p, pathSs, s))
        if (prods.length > 0) ssOut.push({ ...ss, products: prods })
      }
      if (direct.length > 0 || ssOut.length > 0) {
        subs.push({ ...sub, products: direct, subsubcategorias: ssOut })
      }
    }
    if (subs.length > 0) out.push({ ...c, subcategories: subs })
  }
  return out
}

/** Misma cuenta que la tienda: productos listados en la sub (directos + sub-sub). */
function countProductsInSub(node: SubcategoryRow): number {
  const direct = node.products?.length ?? 0
  const inSs =
    node.subsubcategorias?.reduce((n, ss) => n + (ss.products?.length ?? 0), 0) ?? 0
  return direct + inSs
}

function countProductsInTree(cats: CategoryView[]): number {
  let n = 0
  for (const c of cats) {
    for (const sub of c.subcategories) {
      n += countProductsInSub(sub)
    }
  }
  return n
}

function toMozoProduct(p: ProductRow, pathSegments: [string, string, string | null]): MozoProduct {
  const pathLabel = formatCatalogPath(pathSegments) || '—'
  return {
    id: p.id,
    name: p.name,
    price: Number(p.price),
    stock_quantity: p.stock_quantity,
    image_path: p.image_path,
    pathLabel,
  }
}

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

const minusBtnClass =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-rose-700/50 bg-zinc-950/90 text-lg font-semibold leading-none text-rose-100 shadow-inner shadow-black/20 transition hover:border-rose-500/70 hover:bg-rose-950/50 active:scale-95 disabled:pointer-events-none disabled:opacity-35'

const plusBtnClass =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-rose-500/60 bg-gradient-to-b from-rose-600 to-rose-800 text-lg font-semibold leading-none text-white shadow-md shadow-rose-950/40 transition hover:from-rose-500 hover:to-rose-700 active:scale-95 disabled:pointer-events-none disabled:opacity-35'

function StockProductLine({
  product,
  pathSegments,
  ticketQty,
  onInc,
  onDec,
  onOpenPhotos,
}: {
  product: ProductRow
  pathSegments: [string, string, string | null]
  ticketQty: (variantId: string | null) => number
  onInc: (variantId: string | null, variantLabel: string | null) => void
  onDec: (variantId: string | null, variantLabel: string | null) => void
  onOpenPhotos?: () => void
}) {
  const variants = listedVariants(product)
  const hasVariants = variants.length > 0
  const [variantId, setVariantId] = useState<string | null>(() => variants[0]?.id ?? null)
  const selectedVariant = variantId ? variants.find((v) => v.id === variantId) : null
  const mozo = toMozoProduct(product, pathSegments)
  const paths = collectProductImagePaths(product)
  const thumbUrl = paths[0] ? getProductImageUrl(paths[0], 'card') : null
  const maxStock = selectedVariant?.stock_quantity ?? product.stock_quantity
  const unitPrice = mozo.price
  const canZoom = paths.length > 0 && onOpenPhotos
  const qty = ticketQty(variantId)
  const variantLabel = selectedVariant?.size_label ?? null

  return (
    <article className="overflow-visible rounded-lg border border-red-500/45 bg-zinc-950/25 p-2 shadow-md ring-1 ring-red-500/25 sm:p-3">
      <div className="min-w-0 rounded-lg border border-zinc-800/60 bg-zinc-900/45 p-3">
        <h3 className="mb-2 text-sm font-medium leading-snug text-zinc-100">{product.name}</h3>
        <div className="flex gap-3">
          {paths.length > 0 ? (
            <button
              type="button"
              disabled={!canZoom}
              onClick={canZoom ? onOpenPhotos : undefined}
              className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-800 ring-1 ring-zinc-700 ${
                canZoom
                  ? 'cursor-zoom-in transition hover:ring-rose-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/55'
                  : 'cursor-default'
              }`}
              aria-label={canZoom ? `Ver fotos de ${product.name}` : undefined}
            >
              {thumbUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] text-zinc-500">
                  foto
                </div>
              )}
              {paths.length > 1 ? (
                <span className="absolute bottom-1 right-1 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-medium text-zinc-200">
                  +{paths.length - 1}
                </span>
              ) : null}
            </button>
          ) : (
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-800 text-[10px] text-zinc-600">
              sin foto
            </div>
          )}
          <div className="min-w-0 flex-1">
            {product.description ? (
              <p className="line-clamp-2 text-xs text-zinc-500">{product.description}</p>
            ) : null}
            <p className="mt-2 text-rose-300">{formatMoneyArs(unitPrice)}</p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Stock{hasVariants && selectedVariant ? ` talle ${selectedVariant.size_label}` : ''}:{' '}
              {maxStock}
              {mozo.pathLabel ? (
                <span className="mt-0.5 block truncate text-[10px] text-zinc-600">
                  {mozo.pathLabel}
                </span>
              ) : null}
            </p>
            {hasVariants ? (
              <label className="mt-2 block text-[11px] text-zinc-400">
                Talle
                <select
                  value={variantId ?? ''}
                  onChange={(e) => setVariantId(e.target.value || null)}
                  className="mt-1 w-full rounded border border-zinc-600 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-100"
                >
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.size_label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                disabled={qty <= 0 || (hasVariants && !variantId)}
                aria-label="Quitar uno del ticket"
                onClick={() => onDec(variantId, variantLabel)}
                className={minusBtnClass}
              >
                −
              </button>
              <span className="min-w-[2rem] text-center text-sm font-semibold tabular-nums text-zinc-100">
                {qty}
              </span>
              <button
                type="button"
                disabled={hasVariants && !variantId}
                aria-label="Sumar uno al ticket"
                onClick={() => onInc(variantId, variantLabel)}
                className={plusBtnClass}
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function StockProductGrid({
  products,
  pathSegmentsForProduct,
  ticketQty,
  onAdjust,
  onOpenPhotos,
}: {
  products: ProductRow[]
  pathSegmentsForProduct: (_p: ProductRow) => [string, string, string | null]
  ticketQty: (productId: string, variantId: string | null) => number
  onAdjust: (
    product: ProductRow,
    pathSegments: [string, string, string | null],
    variantId: string | null,
    variantLabel: string | null,
    delta: number,
  ) => void
  onOpenPhotos: (product: ProductRow) => void
}) {
  return (
    <ul className="grid list-none gap-4 pb-2 sm:grid-cols-2">
      {products.map((p) => {
        const segs = pathSegmentsForProduct(p)
        return (
          <li key={p.id} className="list-none overflow-visible">
            <StockProductLine
              product={p}
              pathSegments={segs}
              ticketQty={(variantId) => ticketQty(p.id, variantId)}
              onInc={(variantId, variantLabel) => onAdjust(p, segs, variantId, variantLabel, 1)}
              onDec={(variantId, variantLabel) => onAdjust(p, segs, variantId, variantLabel, -1)}
              onOpenPhotos={() => onOpenPhotos(p)}
            />
          </li>
        )
      })}
    </ul>
  )
}

export function StockMozo({
  categories,
  collapseTick = 0,
}: {
  categories: CategoryRow[]
  collapseTick?: number
}) {
  const [q, setQ] = useState('')
  const [basket, setBasket] = useState<Record<string, BasketLine>>({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [lightbox, setLightbox] = useState<ProductLightboxPayload | null>(null)

  const catalogRef = useRef<HTMLDetailsElement>(null)
  const ticketRef = useRef<HTMLDetailsElement>(null)
  const treeRootRef = useRef<HTMLDivElement>(null)

  const sortedCatalog = useMemo(() => sortCatalogLikeStore(categories), [categories])
  const visibleTree = useMemo(() => filterStockTree(sortedCatalog, q), [sortedCatalog, q])
  const productCount = useMemo(() => countProductsInTree(visibleTree), [visibleTree])
  const totalInCatalog = useMemo(() => countProductsInTree(sortedCatalog), [sortedCatalog])

  const ticketQty = useCallback(
    (productId: string, variantId: string | null) =>
      basket[basketLineKey(productId, variantId)]?.qty ?? 0,
    [basket],
  )

  const adjustTicket = useCallback(
    (
      product: ProductRow,
      pathSegments: [string, string, string | null],
      variantId: string | null,
      variantLabel: string | null,
      delta: number,
    ) => {
      const mozo = toMozoProduct(product, pathSegments)
      if (delta === 0) return
      if (listedVariants(product).length > 0 && !variantId) return
      const key = basketLineKey(mozo.id, variantId)
      setBasket((prev) => {
        const cur = prev[key]
        const currentQty = cur?.qty ?? 0
        const next = currentQty + delta
        if (next <= 0) {
          const rest = { ...prev }
          delete rest[key]
          return rest
        }
        return {
          ...prev,
          [key]: { product: mozo, qty: next, variantId, variantLabel },
        }
      })
    },
    [],
  )

  useEffect(() => {
    if (collapseTick === 0) return
    catalogRef.current?.removeAttribute('open')
    ticketRef.current?.removeAttribute('open')
    treeRootRef.current?.querySelectorAll('details[data-stock-branch]').forEach((el) => {
      el.removeAttribute('open')
    })
  }, [collapseTick])

  function setQty(lineKey: string, qty: number) {
    setBasket((prev) => {
      const cur = prev[lineKey]
      if (!cur) return prev
      const qn = Math.max(0, Math.floor(qty))
      if (qn === 0) {
        const rest = { ...prev }
        delete rest[lineKey]
        return rest
      }
      return { ...prev, [lineKey]: { ...cur, qty: qn } }
    })
  }

  const lines = Object.values(basket)
  const total = lines.reduce((s, l) => s + l.product.price * l.qty, 0)

  const openProductPhotos = useCallback((product: ProductRow) => {
    const paths = collectProductImagePaths(product)
    if (paths.length === 0) return
    setLightbox({
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      imagePaths: paths,
    })
  }, [])

  async function confirmSale() {
    if (lines.length === 0) return
    setBusy(true)
    setMsg('')
    const sb = createClient()
    const payload = lines.map((l) => ({
      product_id: l.product.id,
      quantity: l.qty,
      unit_price: l.product.price,
      ...(l.variantId
        ? { variant_id: l.variantId, size_label: l.variantLabel ?? undefined }
        : {}),
    }))
    const { error } = await sb.rpc('register_in_person_sale', { lines: payload })
    setBusy(false)
    if (error) {
      setMsg(error.message)
      return
    }
    setBasket({})
    setMsg('Venta registrada y stock actualizado.')
    window.location.reload()
  }

  const countLabel =
    q.trim().length > 0 ? `${productCount} / ${totalInCatalog}` : String(productCount)

  return (
    <section className={`${storeCatalogFrameSubClass} p-4`}>
      <ProductImageLightbox
        open={lightbox != null}
        payload={lightbox}
        onClose={() => setLightbox(null)}
      />
      <h2 className="text-lg font-semibold text-amber-100">Venta en persona</h2>

      <details
        ref={catalogRef}
        open
        className={`group mt-3 ${storeCatalogFrameSubClass}`}
      >
        <summary className="catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-lg border-b border-zinc-800 bg-zinc-950/60 px-3 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-zinc-900/80">
          <span>
            Catálogo <span className="text-zinc-500">({countLabel})</span>
          </span>
          {chevron()}
        </summary>
        <div className="p-3">
          <label htmlFor="stock-mozo-product-search" className="sr-only">
            Buscar producto
          </label>
          <input
            id="stock-mozo-product-search"
            name="stock_mozo_product_search"
            type="text"
            autoComplete="off"
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
            placeholder="Buscar por nombre o rubro…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </details>

      <div className={`mt-3 ${stockMozoCatalogTreeFrameClass}`}>
        <div
          ref={treeRootRef}
          className="overflow-x-visible p-3 pb-4"
        >
          {visibleTree.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-zinc-500">
                {sortedCatalog.length === 0
                  ? 'No hay categorías cargadas en el catálogo.'
                  : 'Ningún producto coincide con la búsqueda.'}
              </p>
            ) : (
              <div className="space-y-3">
                {visibleTree.map((cat) => {
                  const catProductCount = cat.subcategories.reduce(
                    (n, s) => n + countProductsInSub(s),
                    0,
                  )
                  return (
                    <LazyDetailsBranch
                      key={cat.id}
                      dataStockBranch
                      className={storeCatalogFrameCategoryClass}
                      summary={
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
                            <span
                              className={storeAccordionCountCategory}
                              title={`${catProductCount} producto${catProductCount === 1 ? '' : 's'}`}
                            >
                              {catProductCount}
                            </span>
                          ) : null}
                          {chevron()}
                        </span>
                      </summary>
                      }
                    >
                      <div className="space-y-2 border-t border-rose-900/20 bg-zinc-950/30 px-2 py-3">
                        {cat.subcategories.map((sub) => {
                          const nSub = countProductsInSub(sub)
                          return (
                            <LazyDetailsBranch
                              key={sub.id}
                              dataStockBranch
                              className={stockMozoFrameSubClass}
                              hasContent={sub.products.length > 0 || (sub.subsubcategorias ?? []).length > 0}
                              summary={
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
                                    <span
                                      className={storeAccordionCountSub}
                                      title={`${nSub} producto${nSub === 1 ? '' : 's'}`}
                                    >
                                      {nSub}
                                    </span>
                                  ) : null}
                                  {chevron()}
                                </span>
                              </summary>
                              }
                            >
                              <div className="space-y-4 border-t border-zinc-800/50 bg-zinc-950/40 px-2 py-3 sm:px-3">
                                {sub.products.length > 0 ? (
                                  <StockProductGrid
                                    products={sub.products}
                                    pathSegmentsForProduct={() => [cat.name, sub.name, null]}
                                    ticketQty={ticketQty}
                                    onAdjust={adjustTicket}
                                    onOpenPhotos={openProductPhotos}
                                  />
                                ) : null}
                                {(sub.subsubcategorias ?? []).length > 0 ? (
                                  <div
                                    className={
                                      sub.products.length > 0
                                        ? 'space-y-3 border-t border-zinc-800/50 pt-3'
                                        : 'space-y-3'
                                    }
                                  >
                                    {(sub.subsubcategorias ?? []).map((ss) => {
                                      const nSs = ss.products.length
                                      return (
                                        <LazyDetailsBranch
                                          key={ss.id}
                                          dataStockBranch
                                          className={stockMozoFrameSubsubClass}
                                          hasContent={ss.products.length > 0}
                                          summary={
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
                                              {nSs > 0 ? (
                                                <span
                                                  className={storeAccordionCountSubsub}
                                                  title={`${nSs} producto${nSs === 1 ? '' : 's'}`}
                                                >
                                                  {nSs}
                                                </span>
                                              ) : null}
                                              {chevron()}
                                            </span>
                                          </summary>
                                          }
                                        >
                                          <div className="overflow-visible border-t border-rose-900/20 bg-zinc-950/25 px-2 py-3 pb-5 sm:px-3">
                                            {ss.products.length > 0 ? (
                                              <StockProductGrid
                                                products={ss.products}
                                                pathSegmentsForProduct={() => [
                                                  cat.name,
                                                  sub.name,
                                                  ss.name,
                                                ]}
                                                ticketQty={ticketQty}
                                                onAdjust={adjustTicket}
                                                onOpenPhotos={openProductPhotos}
                                              />
                                            ) : null}
                                          </div>
                                        </LazyDetailsBranch>
                                      )
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            </LazyDetailsBranch>
                          )
                        })}
                      </div>
                    </LazyDetailsBranch>
                  )
                })}
              </div>
            )}
        </div>
      </div>

      <details
        ref={ticketRef}
        open
        className={`group mt-4 ${storeCatalogFrameSubClass}`}
      >
        <summary className="catalog-accordion-summary flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-lg border-b border-amber-900/40 bg-amber-950/40 px-3 py-2.5 text-sm font-medium text-amber-100 transition hover:bg-amber-950/55">
          <span>Ticket actual</span>
          <svg
            className="h-4 w-4 shrink-0 text-amber-400/80 transition-transform duration-200 ease-out group-open:rotate-180"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden
          >
            <path d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" />
          </svg>
        </summary>
        <div className="p-3">
          {lines.length === 0 ? (
            <p className="text-xs text-white">Vacío</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {lines.map((l) => {
                const lineKey = basketLineKey(l.product.id, l.variantId)
                return (
                <li key={lineKey} className="flex items-center gap-2">
                  <span className="flex-1 truncate">
                    {l.product.name}
                    {l.variantLabel ? (
                      <span className="text-rose-200/90"> · talle {l.variantLabel}</span>
                    ) : null}
                  </span>
                  <input
                    id={`stock-mozo-line-qty-${lineKey}`}
                    name={`stock_mozo_line_qty_${lineKey}`}
                    type="number"
                    min={1}
                    autoComplete="off"
                    aria-label={`Cantidad de ${l.product.name}`}
                    className="w-14 rounded border border-zinc-700 bg-zinc-950 px-1 text-center text-xs"
                    value={l.qty}
                    onChange={(e) =>
                      setQty(lineKey, Number.parseInt(e.target.value, 10))
                    }
                  />
                  <span className="w-24 text-right text-amber-100">
                    {formatMoneyArs(l.product.price * l.qty)}
                  </span>
                </li>
                )
              })}
            </ul>
          )}
          <div className="mt-2 flex justify-between border-t border-amber-900/40 pt-2 text-sm font-semibold">
            Total
            <span>{formatMoneyArs(total)}</span>
          </div>
          {msg ? <p className="mt-2 text-xs text-green-400">{msg}</p> : null}
          <button
            type="button"
            disabled={lines.length === 0 || busy}
            onClick={() => void confirmSale()}
            className="mt-3 w-full rounded-lg border border-amber-500/90 bg-amber-500 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-amber-400 disabled:opacity-40"
          >
            {busy ? 'Guardando…' : 'Confirmar venta'}
          </button>
        </div>
      </details>
    </section>
  )
}
