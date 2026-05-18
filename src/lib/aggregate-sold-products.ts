import { collectProductImagePaths } from '@/lib/product-images'
import { isRingCategoryName } from '@/lib/ring-stock'

import type { StatsSaleLine } from '@/components/stock-sales-history'

export type StatsSaleRow = {
  in_person_sale_lines: StatsSaleLine[] | null
}

export type SoldProductGroup = {
  productId: string
  name: string
  imagePaths: string[]
  isRing: boolean
  totalUnits: number
  totalMoney: number
  sizes: { label: string; units: number }[]
}

const NO_SIZE_KEY = '__sin_talle__'
const NO_SIZE_LABEL = 'Sin talle en registro'

function lineCategoryName(line: StatsSaleLine): string {
  return line.products?.subcategories?.categories?.name ?? ''
}

function lineSizeLabel(line: StatsSaleLine): string | null {
  const raw = line.size_label?.trim() || line.product_variants?.size_label?.trim()
  return raw || null
}

export function aggregateSoldProducts(sales: StatsSaleRow[]): SoldProductGroup[] {
  const byProduct = new Map<
    string,
    {
      name: string
      imagePaths: string[]
      isRing: boolean
      totalUnits: number
      totalMoney: number
      bySize: Map<string, number>
    }
  >()

  for (const sale of sales) {
    for (const line of sale.in_person_sale_lines ?? []) {
      const pid = line.product_id
      const pname = line.products?.name ?? 'Producto'
      const catName = lineCategoryName(line)
      const isRing = isRingCategoryName(catName)
      const money = line.quantity * Number(line.unit_price)
      const sizeLabel = lineSizeLabel(line)

      let group = byProduct.get(pid)
      if (!group) {
        group = {
          name: pname,
          imagePaths: line.products
            ? collectProductImagePaths(line.products)
            : [],
          isRing,
          totalUnits: 0,
          totalMoney: 0,
          bySize: new Map(),
        }
        byProduct.set(pid, group)
      }

      group.totalUnits += line.quantity
      group.totalMoney += money

      if (sizeLabel) {
        const k = sizeLabel
        group.bySize.set(k, (group.bySize.get(k) ?? 0) + line.quantity)
      } else if (isRing) {
        group.bySize.set(NO_SIZE_KEY, (group.bySize.get(NO_SIZE_KEY) ?? 0) + line.quantity)
      }
    }
  }

  return [...byProduct.entries()]
    .map(([productId, g]) => {
      const sizes = [...g.bySize.entries()]
        .map(([key, units]) => ({
          label: key === NO_SIZE_KEY ? NO_SIZE_LABEL : key,
          units,
          sortKey: key === NO_SIZE_KEY ? 9999 : Number.parseInt(key.replace(/\D/g, ''), 10) || 0,
        }))
        .sort((a, b) => a.sortKey - b.sortKey || a.label.localeCompare(b.label, 'es'))
        .map(({ label, units }) => ({ label, units }))

      return {
        productId,
        name: g.name,
        imagePaths: g.imagePaths,
        isRing: g.isRing,
        totalUnits: g.totalUnits,
        totalMoney: g.totalMoney,
        sizes,
      }
    })
    .sort((a, b) => b.totalUnits - a.totalUnits || a.name.localeCompare(b.name, 'es'))
}

export function soldProductsFilterLabel(opts: {
  adminLabel: string | null
  from: string
  to: string
  saleCount: number
}): string {
  const who = opts.adminLabel ?? 'Todos los vendedores'
  return `${who} · ${opts.from} → ${opts.to} · ${opts.saleCount} venta${opts.saleCount === 1 ? '' : 's'}`
}
