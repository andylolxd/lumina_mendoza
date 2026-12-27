'use client'

import { createClient } from '@/lib/supabase/browser'
import { useRouter } from 'next/navigation'

export function LogoutButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      className="flex min-h-11 items-center px-2 text-[0.9375rem] font-medium text-muted transition-colors hover:text-ink"
      onClick={async () => {
        const sb = createClient()
        await sb.auth.signOut()
        router.push('/admin/login')
        router.refresh()
      }}
    >
      Salir
    </button>
  )
}
