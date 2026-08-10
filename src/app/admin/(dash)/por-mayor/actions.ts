'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/admin'
import { createServiceRoleClient } from '@/lib/supabase/service-role'
import { runBlingWholesaleImport, type WholesaleImportResult } from '@/lib/wholesale-import-runner'

export type WholesaleActionResult =
  | { ok: true; message: string; result?: WholesaleImportResult }
  | { ok: false; error: string }

export async function importBlingWholesaleAction(margin: number): Promise<WholesaleActionResult> {
  await requireAdmin()
  if (!Number.isFinite(margin) || margin <= 0) {
    return { ok: false, error: 'Margen inválido.' }
  }

  try {
    const svc = createServiceRoleClient()
    const result = await runBlingWholesaleImport(svc, { margin })
    revalidatePath('/admin/por-mayor')
    revalidatePath('/por-mayor')
    return {
      ok: true,
      message: `Importación lista: ${result.imported} nuevos, ${result.updated} actualizados, ${result.failed} fallos.`,
      result,
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error al importar' }
  }
}

export async function deleteWholesaleProductAction(id: string): Promise<WholesaleActionResult> {
  await requireAdmin()
  const svc = createServiceRoleClient()
  const { data: row } = await svc.from('wholesale_products').select('image_path').eq('id', id).maybeSingle()
  const { error } = await svc.from('wholesale_products').delete().eq('id', id)
  if (error) return { ok: false, error: error.message }
  if (row?.image_path) {
    await svc.storage.from('product-images').remove([row.image_path])
  }
  revalidatePath('/admin/por-mayor')
  revalidatePath('/por-mayor')
  return { ok: true, message: 'Producto eliminado.' }
}

export async function toggleWholesaleProductAction(
  id: string,
  active: boolean,
): Promise<WholesaleActionResult> {
  await requireAdmin()
  const svc = createServiceRoleClient()
  const { error } = await svc.from('wholesale_products').update({ active }).eq('id', id)
  if (error) return { ok: false, error: error.message }
  revalidatePath('/admin/por-mayor')
  revalidatePath('/por-mayor')
  return { ok: true, message: active ? 'Producto visible.' : 'Producto oculto.' }
}
