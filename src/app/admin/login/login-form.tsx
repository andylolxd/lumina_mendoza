'use client'

import { usernameOrEmailToSupabaseEmail } from '@/lib/auth-login'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'

export function LoginForm() {
  const searchParams = useSearchParams()
  const errParam = searchParams.get('error')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(
    errParam === 'no_autorizado'
      ? 'Esta cuenta no tiene permiso para entrar al panel. Pedile a un administrador que la agregue en Equipo.'
      : '',
  )
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const emailForAuth = usernameOrEmailToSupabaseEmail(username)
    if (!emailForAuth) {
      setLoading(false)
      setError('Ingresá un usuario válido (letras, números, punto, guión).')
      return
    }

    const loginRes = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ username, password }),
    })
    const loginBody = (await loginRes.json().catch(() => ({}))) as { error?: string; ok?: boolean }
    setLoading(false)
    if (!loginRes.ok) {
      if (loginRes.status === 403 || loginBody.error === 'no_autorizado') {
        setError(
          'Esta cuenta no tiene permiso para entrar al panel. Pedile a un administrador que la agregue en Equipo.',
        )
        return
      }
      setError(
        loginRes.status === 401
          ? 'Usuario o contraseña incorrectos.'
          : 'No se pudo iniciar sesión. Probá de nuevo en unos minutos.',
      )
      return
    }

    window.location.assign('/admin/catalog')
  }

  return (
    <main className="tienda grid min-h-dvh md:grid-cols-2">
      <div className="relative h-44 overflow-hidden bg-[#3a211b] md:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/portada.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[36%_50%]"
        />
      </div>
      <div className="flex items-center px-4 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <p className="font-display text-2xl font-semibold">Lumina Mendoza</p>
          <h1 className="mt-1 text-lg text-muted">Acceso del local</h1>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-[0.9375rem] font-medium" htmlFor="username">
                Usuario
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className="field"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[0.9375rem] font-medium" htmlFor="password">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error ? (
              <p role="alert" className="text-[0.9375rem] text-[var(--danger)]">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          <p className="mt-8 border-t border-line pt-5 text-[0.9375rem] text-muted">
            ¿Viniste a comprar? No hace falta iniciar sesión.{' '}
            <Link href="/" className="font-medium text-copper underline underline-offset-4">
              Ir a la tienda
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
