import type { CSSProperties } from 'react'

/** Fondo tienda (~60 KB). Si querés blur, difuminá esta imagen en origen y reemplazá el WebP (sin blur en CSS: más liviano al scroll). */
export const STORE_INFINITE_BG_SRC = '/images/store-infinite-bg.webp'

/** Fondo único tienda: una imagen `cover` con render pixelado. */
export const storeTiendaFullBackgroundStyle: CSSProperties = {
  backgroundImage: `url(${STORE_INFINITE_BG_SRC})`,
  backgroundRepeat: 'no-repeat',
  backgroundSize: 'cover',
  backgroundPosition: 'center top',
  imageRendering: 'pixelated',
}

/** Capa fija (tienda y `/c/[id]`). Sin `filter: blur` en CSS para no penalizar GPU en móviles. */
export const storeTiendaBackgroundLayerClassName =
  'pointer-events-none fixed inset-0 z-0 min-h-[100dvh]'

/** Marcos de los árboles y tarjetas del panel. */
export const storeCatalogFrameCategoryClass =
  'group scroll-mt-32 overflow-hidden rounded-2xl border border-line bg-surface'

export const storeCatalogFrameCategoryEllosClass = storeCatalogFrameCategoryClass

export const storeCatalogFrameSubClass =
  'group overflow-hidden rounded-xl border border-line bg-surface'

export const storeCatalogFrameSubsubClass =
  'group overflow-hidden rounded-lg border border-line bg-page'
