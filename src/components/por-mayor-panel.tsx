'use client'

import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'
import { formatMoneyArs } from '@/lib/format'
import { getProductImageUrl } from '@/lib/publicUrl'
import type { WholesaleCategorySummary, WholesaleProductRow } from '@/types/wholesale'
import {
  deleteWholesaleProductAction,
  toggleWholesaleProductAction,
} from '@/app/admin/(dash)/por-mayor/actions'
import { WHOLESALE_DEFAULT_MARGIN, formatWholesaleMarginLabel } from '@/lib/wholesale-pricing'

const ADMIN_PAGE_SIZE = 20

type Props = {
  categories: WholesaleCategorySummary[]
  totalProducts: number
}

export function PorMayorPanel({ categories, totalProducts }: Props) {
  const [margin, setMargin] = useState(WHOLESALE_DEFAULT_MARGIN)
  const [filter, setFilter] = useState('')
  const [debouncedFilter, setDebouncedFilter] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const [mounted, setMounted] = useState<Set<string>>(() => new Set())
  const [importLog, setImportLog] = useState<string[]>([])
  const [importing, setImporting] = useState(false)
  const [pending, startTransition] = useTransition()
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedFilter(filter.trim()), 300)
    return () => window.clearTimeout(t)
  }, [filter])

  const searching = debouncedFilter.length > 0

  const runImport = useCallback(async () => {
    setImporting(true)
    setImportLog(['Conectando con Bling…'])
    try {
      const discoverRes = await fetch('/api/admin/wholesale/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ phase: 'discover', margin }),
      })
      const discoverJson = (await discoverRes.json()) as {
        error?: string
        catalog?: unknown[]
        total?: number
      }
      if (!discoverRes.ok) throw new Error(discoverJson.error ?? 'Error al descubrir')

      const catalog = discoverJson.catalog ?? []
      setImportLog((l) => [...l, `Encontrados ${catalog.length} productos. Importando…`])

      let offset = 0
      let imported = 0
      let updated = 0
      let failed = 0

      while (true) {
        const res = await fetch('/api/admin/wholesale/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({ phase: 'import', margin, catalog, offset }),
        })
        const js = (await res.json()) as {
          error?: string
          done?: boolean
          nextOffset?: number
          imported?: number
          updated?: number
          failed?: number
          total?: number
        }
        if (!res.ok) throw new Error(js.error ?? 'Error al importar')

        imported += js.imported ?? 0
        updated += js.updated ?? 0
        failed += js.failed ?? 0
        setImportLog((l) => [
          ...l,
          `Progreso ${js.nextOffset ?? 0} / ${js.total ?? catalog.length}…`,
        ])

        if (js.done) break
        offset = js.nextOffset ?? offset + 8
      }

      setImportLog((l) => [
        ...l,
        `Listo: ${imported} nuevos, ${updated} actualizados, ${failed} fallos (${formatWholesaleMarginLabel(margin)}).`,
      ])
      window.location.reload()
    } catch (e) {
      setImportLog((l) => [...l, e instanceof Error ? e.message : 'Error desconocido'])
    } finally {
      setImporting(false)
    }
  }, [margin])

  function toggleCat(name: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
    setMounted((prev) => new Set(prev).add(name))
  }

  const visibleCategories = useMemo(() => {
    if (!searching) return categories
    const q = debouncedFilter.toLowerCase()
    return categories.filter((c) => c.name.toLowerCase().includes(q))
  }, [categories, debouncedFilter, searching])

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-4 space-y-4">
        <h2 className="text-sm font-semibold text-rose-200">Importar desde Bling</h2>
        <p className="text-xs text-zinc-500">
          Fuente:{' '}
          <a
            href="https://blingbiju.mitiendanube.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-300/90 underline"
          >
            blingbiju.mitiendanube.com
          </a>
          . Imágenes optimizadas en Storage; en vitrina se sirven redimensionadas (WebP).
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block space-y-1">
            <span className="text-xs text-zinc-400">Margen ({formatWholesaleMarginLabel(margin)})</span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-500">×</span>
              <input
                type="number"
                min={1}
                max={10}
                step={0.1}
                value={margin}
                disabled={importing}
                onChange={(e) => setMargin(Number(e.target.value) || WHOLESALE_DEFAULT_MARGIN)}
                className="w-24 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm"
              />
            </div>
          </label>
          <button
            type="button"
            disabled={importing || pending}
            onClick={() => void runImport()}
            className="rounded-xl border border-white/30 bg-[linear-gradient(148deg,#fbdfd6_0%,#c9896e_62%,#7d4a32_100%)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {importing ? 'Importando…' : 'Importar / actualizar todo'}
          </button>
        </div>
        {importLog.length > 0 && (
          <pre className="max-h-32 overflow-auto rounded-lg bg-zinc-900/80 p-2 text-xs text-zinc-400 whitespace-pre-wrap">
            {importLog.join('\n')}
          </pre>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-zinc-400">{totalProducts} productos por mayor</p>
        <input
          type="search"
          placeholder="Buscar categoría o producto…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm w-full max-w-xs"
        />
      </div>

      {totalProducts === 0 ? (
        <section className="rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-6">
          <p className="text-sm text-zinc-400">
            Todavía no hay productos. Usá &quot;Importar / actualizar todo&quot; para cargar desde Bling.
          </p>
        </section>
      ) : searching ? (
        <AdminSearchResults
          key={`${refreshKey}-${debouncedFilter}`}
          query={debouncedFilter}
          pending={pending}
          onMutate={() => setRefreshKey((k) => k + 1)}
        />
      ) : (
        visibleCategories.map((cat) => {
          const open = expanded.has(cat.name)
          return (
            <section
              key={cat.name}
              className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-950/30"
            >
              <button
                type="button"
                aria-expanded={open}
                onClick={() => toggleCat(cat.name)}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
              >
                <span className="text-sm font-semibold uppercase tracking-wide text-amber-200/90">
                  {cat.name}
                </span>
                <span className="text-xs text-zinc-500">
                  {cat.count} · {open ? '▲' : '▼'}
                </span>
              </button>
              {open && mounted.has(cat.name) ? (
                <AdminCategoryList
                  key={`${refreshKey}-${cat.name}`}
                  categoryName={cat.name}
                  total={cat.count}
                  pending={pending}
                  onMutate={() => setRefreshKey((k) => k + 1)}
                />
              ) : null}
            </section>
          )
        })
      )}
    </div>
  )
}

function AdminCategoryList({
  categoryName,
  total,
  pending,
  onMutate,
}: {
  categoryName: string
  total: number
  pending: boolean
  onMutate: () => void
}) {
  const [items, setItems] = useState<WholesaleProductRow[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const load = useCallback(async (offset: number, append: boolean) => {
    const params = new URLSearchParams({
      category: categoryName,
      offset: String(offset),
      limit: String(ADMIN_PAGE_SIZE),
    })
    const res = await fetch(`/api/admin/wholesale/products?${params}`, { credentials: 'same-origin' })
    const js = (await res.json()) as { items?: WholesaleProductRow[]; error?: string }
    if (!res.ok) throw new Error(js.error ?? 'Error')
    const next = js.items ?? []
    setItems((prev) => (append ? [...prev, ...next] : next))
  }, [categoryName])

  useEffect(() => {
    setLoading(true)
    void load(0, false).finally(() => setLoading(false))
  }, [load])

  function handleDelete(id: string) {
    if (!confirm('¿Eliminar este producto por mayor?')) return
    setBusyId(id)
    startTransition(async () => {
      const res = await deleteWholesaleProductAction(id)
      setBusyId(null)
      if (res.ok) {
        setItems((prev) => prev.filter((p) => p.id !== id))
        onMutate()
      } else alert(res.error)
    })
  }

  function handleToggle(id: string, active: boolean) {
    setBusyId(id)
    startTransition(async () => {
      const res = await toggleWholesaleProductAction(id, !active)
      setBusyId(null)
      if (res.ok) {
        setItems((prev) => prev.map((p) => (p.id === id ? { ...p, active: !active } : p)))
      } else alert(res.error)
    })
  }

  if (loading) {
    return <p className="border-t border-zinc-800/80 p-4 text-sm text-zinc-500">Cargando…</p>
  }

  const remaining = total - items.length

  return (
    <div className="border-t border-zinc-800/80 p-3">
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((p) => (
          <WholesaleAdminCard
            key={p.id}
            product={p}
            busy={busyId === p.id || pending}
            onDelete={() => handleDelete(p.id)}
            onToggle={() => handleToggle(p.id, p.active)}
          />
        ))}
      </ul>
      {remaining > 0 && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => {
              setLoadingMore(true)
              void load(items.length, true).finally(() => setLoadingMore(false))
            }}
            className="rounded-xl border border-zinc-600 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
          >
            {loadingMore ? 'Cargando…' : `Ver más (${remaining})`}
          </button>
        </div>
      )}
    </div>
  )
}

function AdminSearchResults({
  query,
  pending,
  onMutate,
}: {
  query: string
  pending: boolean
  onMutate: () => void
}) {
  const [items, setItems] = useState<WholesaleProductRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({ q: query, offset: '0', limit: String(ADMIN_PAGE_SIZE) })
    void fetch(`/api/admin/wholesale/products?${params}`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((js: { items?: WholesaleProductRow[]; total?: number }) => {
        setItems(js.items ?? [])
        setTotal(js.total ?? 0)
      })
      .finally(() => setLoading(false))
  }, [query])

  if (loading) return <p className="text-sm text-zinc-500">Buscando…</p>

  return (
    <div className="space-y-2">
      <p className="text-xs text-zinc-500">{total} resultados</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((p) => (
          <WholesaleAdminCard
            key={p.id}
            product={p}
            busy={busyId === p.id || pending}
            onDelete={() => {
              if (!confirm('¿Eliminar?')) return
              setBusyId(p.id)
              startTransition(async () => {
                const res = await deleteWholesaleProductAction(p.id)
                setBusyId(null)
                if (res.ok) {
                  setItems((prev) => prev.filter((x) => x.id !== p.id))
                  onMutate()
                } else alert(res.error)
              })
            }}
            onToggle={() => {
              setBusyId(p.id)
              startTransition(async () => {
                const res = await toggleWholesaleProductAction(p.id, !p.active)
                setBusyId(null)
                if (res.ok) {
                  setItems((prev) =>
                    prev.map((x) => (x.id === p.id ? { ...x, active: !p.active } : x)),
                  )
                } else alert(res.error)
              })
            }}
          />
        ))}
      </ul>
    </div>
  )
}

function WholesaleAdminCard({
  product: p,
  busy,
  onDelete,
  onToggle,
}: {
  product: WholesaleProductRow
  busy: boolean
  onDelete: () => void
  onToggle: () => void
}) {
  const img = getProductImageUrl(p.image_path, 'thumb')
  return (
    <li className="flex gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-2">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={img}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-16 w-16 shrink-0 rounded-lg object-contain bg-zinc-800"
        />
      ) : (
        <div className="h-16 w-16 shrink-0 rounded-lg bg-zinc-800" />
      )}
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium leading-snug ${!p.active ? 'text-zinc-500 line-through' : ''}`}>
          {p.name}
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Costo ref. {formatMoneyArs(p.source_price)} →{' '}
          <span className="text-amber-200">{formatMoneyArs(p.sell_price)}</span>
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onToggle}
            className="text-xs text-amber-300 underline disabled:opacity-50"
          >
            {p.active ? 'Ocultar' : 'Mostrar'}
          </button>
          <a
            href={p.supplier_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-zinc-500 underline"
          >
            Ver en Bling
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={onDelete}
            className="text-xs text-red-400 underline disabled:opacity-50"
          >
            Eliminar
          </button>
        </div>
      </div>
    </li>
  )
}
