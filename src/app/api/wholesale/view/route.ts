import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { incrementWholesaleViewCount } from '@/lib/fetch-wholesale'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: string }
    const id = body.id?.trim()
    if (!id) {
      return NextResponse.json({ error: 'id requerido' }, { status: 400 })
    }
    const supabase = await createClient()
    await incrementWholesaleViewCount(supabase, id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Error' },
      { status: 500 },
    )
  }
}
