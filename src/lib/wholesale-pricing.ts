/** Multiplicador sobre costo Bling: 1.6 = +60% (no duplicar al 100%). */
export const WHOLESALE_DEFAULT_MARGIN = 1.6

export function applyWholesaleMargin(
  sourcePrice: number,
  margin: number = WHOLESALE_DEFAULT_MARGIN,
): number {
  return Math.round(sourcePrice * margin)
}

/** Etiqueta legible para UI (ej. "×1.6 (+60%)"). */
export function formatWholesaleMarginLabel(margin: number = WHOLESALE_DEFAULT_MARGIN): string {
  const pct = Math.round((margin - 1) * 100)
  return `×${margin} (+${pct}%)`
}
