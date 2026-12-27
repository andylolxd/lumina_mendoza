import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { parseSharedCartItems } from '@/lib/shared-cart-items'
import { resolveCartItems } from '@/lib/resolve-cart-items'

export type SharedCartItem = {
  product_id: string
  name: string
  unit_price: number
  quantity: number
  /** Si el ítem es una variante (talle de anillo, etc.). */
  variant_id?: string | null
  variant_label?: string | null
  /** Categoría de tienda (primer nivel): para agrupar el detalle en WhatsApp. */
  category_id?: string | null
  category_name?: string | null
  category_sort_order?: number | null
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { items?: unknown; channel?: string }
    const parsed = parseSharedCartItems(body.items)
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }

    const channel = body.channel === 'wholesale' ? 'wholesale' : 'retail'

    const supabase = createServiceClient()
    const resolved = await resolveCartItems(supabase, parsed.items, channel)
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status })
    }

    const { data, error } = await supabase
      .from('shared_carts')
      .insert({ items: resolved.items, channel })
      .select('id')
      .single()

    if (error) throw error
    return NextResponse.json({ id: data.id, items: resolved.items })
  } catch (e) {
    console.error(e)
    return NextResponse.json(
      { error: 'No se pudo guardar el carrito' },
      { status: 500 },
    )
  }
}
