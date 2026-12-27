import { Suspense } from 'react'
import { LoginForm } from './login-form'

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-page text-muted">
          Cargando…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
