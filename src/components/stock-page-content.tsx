'use client'

import { StockAdjustPanel } from '@/components/stock-adjust-panel'
import { StockMozo } from '@/components/stock-mozo'
import { StockSalesHistory } from '@/components/stock-sales-history'
import { StockLowDemandPanel } from '@/components/stock-low-demand-panel'
import { StockSalesStats } from '@/components/stock-sales-stats'
import type { CategoryRow } from '@/types/catalog'
import { useState } from 'react'

const collapseAllBtnClass =
  'shrink-0 rounded-lg border border-zinc-600 bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-rose-600/50 hover:bg-zinc-700 hover:text-rose-100'

const tabBtnBase =
  'rounded-lg px-3 py-2 text-sm font-medium shadow-sm transition border'
const tabActive = 'border-transparent bg-primary text-on-primary'
const tabInactive = 'border-zinc-600 bg-zinc-900/75 text-white hover:border-zinc-500 hover:bg-zinc-800'

type TabId = 'venta' | 'stock' | 'historial' | 'stats' | 'lowdemand'

export function StockPageContent({ categories }: { categories: CategoryRow[] }) {
  const [tab, setTab] = useState<TabId>('venta')
  const [collapseTick, setCollapseTick] = useState(0)

  const handleCollapseAll = () => {
    setCollapseTick((n) => n + 1)
  }

  const showTreeTools = tab === 'venta' || tab === 'stock' || tab === 'lowdemand'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-rose-100">Stock</h1>
          <p className="mt-1 text-sm text-muted">
            Venta en persona, ajuste de inventario, historial y estadísticas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showTreeTools ? (
            <button type="button" className={collapseAllBtnClass} onClick={handleCollapseAll}>
              Contraer todo
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-2">
        <button
          type="button"
          className={`${tabBtnBase} ${tab === 'venta' ? tabActive : tabInactive}`}
          onClick={() => setTab('venta')}
        >
          Venta en persona
        </button>
        <button
          type="button"
          className={`${tabBtnBase} ${tab === 'stock' ? tabActive : tabInactive}`}
          onClick={() => setTab('stock')}
        >
          Stock
        </button>
        <button
          type="button"
          className={`${tabBtnBase} ${tab === 'historial' ? tabActive : tabInactive}`}
          onClick={() => setTab('historial')}
        >
          Historial
        </button>
        <button
          type="button"
          className={`${tabBtnBase} ${tab === 'stats' ? tabActive : tabInactive}`}
          onClick={() => setTab('stats')}
        >
          Estadísticas
        </button>
        <button
          type="button"
          className={`${tabBtnBase} ${tab === 'lowdemand' ? tabActive : tabInactive}`}
          onClick={() => setTab('lowdemand')}
        >
          Baja demanda
        </button>
      </div>

      {tab === 'venta' ? <StockMozo categories={categories} collapseTick={collapseTick} /> : null}

      {tab === 'stock' ? <StockAdjustPanel categories={categories} collapseTick={collapseTick} /> : null}

      {tab === 'historial' ? <StockSalesHistory collapseTick={collapseTick} /> : null}

      {tab === 'stats' ? <StockSalesStats collapseTick={collapseTick} /> : null}

      {tab === 'lowdemand' ? (
        <StockLowDemandPanel categories={categories} collapseTick={collapseTick} />
      ) : null}
    </div>
  )
}
