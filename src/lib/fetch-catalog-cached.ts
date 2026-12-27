import { createClient } from '@supabase/supabase-js'
import { unstable_cache } from 'next/cache'
import { fetchCategoriesWithNested } from '@/lib/fetch-catalog'
import { summarizeCategories } from '@/lib/store-categories'

/**
 * Catálogo público compartido entre visitas: una lectura a Supabase cada 5 minutos en lugar de una por visita.
 * Sin sesión ni cookies. El precio final siempre lo confirma el servidor al crear el pedido.
 */
export const fetchPublicCatalogCached = unstable_cache(
  async () => {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    )
    const rows = await fetchCategoriesWithNested(supabase, { storefrontOnly: true })
    // Un fallo de red devuelve listas vacías: se lanza para no guardarlo en la caché.
    if (summarizeCategories(rows).length === 0) throw new Error('Catálogo vacío')
    return rows
  },
  ['catalogo-publico-v1'],
  { revalidate: 300, tags: ['catalogo'] },
)
