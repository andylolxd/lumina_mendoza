import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { cache } from 'react'
import { ProductDetail } from '@/components/product-detail'
import { StoreFooter } from '@/components/store-footer'
import { StoreHeader } from '@/components/store-header'
import { StoreProductCard } from '@/components/store-product-card'
import { fetchPublicCatalogCached } from '@/lib/fetch-catalog-cached'
import { formatMoneyArs, sentenceLabel } from '@/lib/format'
import { collectProductImagePaths } from '@/lib/product-images'
import { CANONICAL_APP_ORIGIN, getProductImageUrl } from '@/lib/publicUrl'
import {
  buildCatalog,
  findItemBySlug,
  productKind,
  productPath,
  relatedItems,
  type StoreItem,
} from '@/lib/store-catalog'
import { categoryPath } from '@/lib/store-categories'
import { siteName, socialMetadata } from '@/lib/store-seo'

type Props = { params: Promise<{ slug: string }> }

/** Cada página se arma en la primera visita y se reutiliza 5 minutos. */
export const revalidate = 300
export function generateStaticParams() {
  return []
}

/** Si Supabase falla, esto lanza: mejor un error pasajero que decirle a Google que el producto no existe. */
const loadCatalog = cache(async () => buildCatalog(await fetchPublicCatalogCached()))

function describe(item: StoreItem): string {
  const { product: p } = item
  const extra = p.description?.trim().replace(/\s+/g, ' ').replace(/\.$/, '')
  return `${p.name}: ${productKind(item).toLocaleLowerCase('es-AR')} de acero quirúrgico a ${formatMoneyArs(Number(p.price))}.${extra ? ` ${extra}.` : ''} Pedilo por WhatsApp en ${siteName}.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = findItemBySlug((await loadCatalog()).items, (await params).slug)
  if (!item) return { title: 'Producto no encontrado', robots: { index: false } }

  const path = productPath(item.product)
  const title = `${item.product.name}, ${productKind(item).toLocaleLowerCase('es-AR')} de acero quirúrgico | ${siteName}`
  const description = describe(item)
  const imagePath = collectProductImagePaths(item.product)[0]
  const image = imagePath ? getProductImageUrl(imagePath, 'detail') : null
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    ...socialMetadata({
      title,
      description,
      path,
      image: image ? { url: image, width: 720, height: 720, alt: item.product.name } : undefined,
    }),
  }
}

function structuredData(item: StoreItem) {
  const { product: p } = item
  const url = `${CANONICAL_APP_ORIGIN}${productPath(p)}`
  const sizes = (p.variants ?? []).filter((v) => v.active ?? true)
  const stock = p.variants?.length
    ? sizes.reduce((n, v) => n + v.stock_quantity, 0)
    : p.stock_quantity
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: p.name,
        description: describe(item),
        image: collectProductImagePaths(p).map((x) => getProductImageUrl(x, 'lightbox')),
        category: productKind(item),
        material: 'Acero quirúrgico',
        url,
        offers: {
          '@type': 'Offer',
          url,
          price: Number(p.price),
          priceCurrency: 'ARS',
          availability: `https://schema.org/${stock > 0 ? 'InStock' : 'OutOfStock'}`,
          seller: { '@id': `${CANONICAL_APP_ORIGIN}/#tienda` },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          ['Inicio', CANONICAL_APP_ORIGIN],
          [
            sentenceLabel(item.category.name),
            `${CANONICAL_APP_ORIGIN}${categoryPath(item.categorySlug)}`,
          ],
          [p.name, url],
        ].map(([name, link], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: link,
        })),
      },
    ],
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const { items } = await loadCatalog()
  const item = findItemBySlug(items, slug)
  if (!item) notFound()

  const path = productPath(item.product)
  // Si cambió el nombre, el enlace viejo lleva al nuevo.
  if (path !== `/producto/${slug}`) permanentRedirect(path)

  const related = relatedItems(items, item)
  const categoryLabel = sentenceLabel(item.category.name)
  const crumb =
    'inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline'

  return (
    <div className="tienda min-h-dvh">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData(item)).replace(/</g, '\\u003c'),
        }}
      />
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-2 sm:px-6 sm:pt-4">
        <nav aria-label="Ruta" className="mb-1 text-[0.9375rem] text-muted sm:mb-3">
          <ol className="flex gap-2">
            <li>
              <Link href="/" className={crumb}>
                Inicio
              </Link>
            </li>
            <li aria-hidden className="flex items-center">
              /
            </li>
            <li>
              <Link href={categoryPath(item.categorySlug)} className={crumb}>
                {categoryLabel}
              </Link>
            </li>
          </ol>
        </nav>

        <ProductDetail
          key={item.product.id}
          product={item.product}
          category={item.category}
          kind={productKind(item)}
          url={`${CANONICAL_APP_ORIGIN}${path}`}
        />

        {related.length > 0 ? (
          <section aria-labelledby="parecidos" className="mt-14 sm:mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 id="parecidos" className="font-display text-[1.625rem] font-semibold sm:text-3xl">
                También te puede gustar
              </h2>
              <Link
                href={categoryPath(item.categorySlug)}
                className="inline-flex min-h-11 items-center font-medium text-copper underline underline-offset-4"
              >
                Ver todo en {categoryLabel.toLocaleLowerCase('es-AR')}
              </Link>
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-4 sm:gap-x-5">
              {related.map((it) => (
                <li key={it.product.id} className="min-w-0">
                  <StoreProductCard product={it.product} category={it.category} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
      <StoreFooter />
    </div>
  )
}
