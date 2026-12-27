const PRODUCT_IMAGES_BUCKET = 'product-images'

type TransformPreset = {
  width: number
  height?: number
  quality: number
  resize: 'cover' | 'contain'
}

/** Miniatura en listas (cuadrado; se ve el producto entero, sin recorte tipo zoom). */
const THUMB: TransformPreset = { width: 192, height: 192, quality: 78, resize: 'contain' }
/** Tarjeta de producto / carrito / stock / admin en miniatura. */
const CARD: TransformPreset = { width: 400, height: 400, quality: 78, resize: 'contain' }
/** Página de producto. */
const DETAIL: TransformPreset = { width: 720, height: 720, quality: 72, resize: 'contain' }
/** Banner de categoría en acordeón. */
const HERO: TransformPreset = { width: 800, quality: 78, resize: 'cover' }
/** Vista ampliada en lightbox (descarga sigue usando el original). */
const LIGHTBOX: TransformPreset = { width: 1200, height: 1200, quality: 85, resize: 'contain' }

export type ProductImageUrlSize = 'thumb' | 'card' | 'detail' | 'hero' | 'lightbox' | 'full'

function transformPreset(size: Exclude<ProductImageUrlSize, 'full'>): TransformPreset {
  switch (size) {
    case 'thumb':
      return THUMB
    case 'detail':
      return DETAIL
    case 'hero':
      return HERO
    case 'lightbox':
      return LIGHTBOX
    default:
      return CARD
  }
}

/** URL del archivo original en Storage (descargas y casos que requieren máxima calidad). */
export function getPublicUrlFromPath(imagePath: string | null): string | null {
  if (!imagePath) return null
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base) return null
  return `${base}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${encodeURI(imagePath)}`
}

/** URL con transformación Supabase (WebP redimensionado) para reducir cached egress. */
export function getProductImageUrl(
  imagePath: string | null,
  size: ProductImageUrlSize = 'card',
): string | null {
  if (!imagePath) return null
  if (size === 'full') return getPublicUrlFromPath(imagePath)

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base) return null

  const { width, height, quality, resize } = transformPreset(size)
  const params = new URLSearchParams({
    width: String(width),
    quality: String(quality),
    format: 'webp',
    resize,
  })
  if (height != null) params.set('height', String(height))
  return `${base}/storage/v1/render/image/public/${PRODUCT_IMAGES_BUCKET}/${encodeURI(imagePath)}?${params}`
}

/** Dominio público. Con www: el dominio sin www redirige acá, y una URL canónica no debe redirigir. */
export const CANONICAL_APP_ORIGIN = 'https://www.luminamendoza.shop'

export function appBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '')
  if (!fromEnv) return 'http://localhost:3000'
  if (/localhost|127\.0\.0\.1/i.test(fromEnv)) return fromEnv
  if (/\.vercel\.app/i.test(fromEnv)) return CANONICAL_APP_ORIGIN
  return fromEnv
}
