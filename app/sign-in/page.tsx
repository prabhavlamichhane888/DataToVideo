'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { signIn } from '@/app/lib/auth-client'

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error: authError } = await signIn.email({ email, password })

    if (authError) {
      setError(authError.message ?? 'Sign in failed')
      setLoading(false)
      return
    }

    router.push('/templates')
  }

  return (
    <main style={{
      background: '#070b12', minHeight: '100vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-syne), sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: 400, padding: '0 24px' }}>
        <Link href="/" style={{
          display: 'block', textAlign: 'center',
          fontFamily: 'var(--font-jetbrains), monospace',
          fontSize: '12px', color: '#00d4ff',
          letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none',
          marginBottom: 40,
        }}>
          DATA<span style={{ color: '#243248', margin: '0 1px' }}>▸</span>VIDEO
        </Link>

        <div style={{
          background: '#0d1520', border: '1px solid #1a2638', padding: '40px',
        }}>
          <h1 style={{
            color: '#e8edf5', fontSize: 24, fontWeight: 700,
            margin: '0 0 32px', letterSpacing: '-0.01em',
          }}>
            Sign in
          </h1>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', color: '#4a607a', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8, fontFamily: 'var(--font-jetbrains), monospace' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%', background: '#070b12', border: '1px solid #1a2638',
                  color: '#e8edf5', padding: '12px 14px', fontSize: 14,
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: '#4a607a', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8, fontFamily: 'var(--font-jetbrains), monospace' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%', background: '#070b12', border: '1px solid #1a2638',
                  color: '#e8edf5', padding: '12px 14px', fontSize: 14,
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            {error && (
              <div style={{ color: '#f43f5e', fontSize: 13, fontFamily: 'var(--font-jetbrains), monospace' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#00d4ff', color: '#070b12',
                border: 'none', padding: '14px',
                fontSize: 14, fontWeight: 700, letterSpacing: '0.04em',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                fontFamily: 'var(--font-syne), sans-serif',
                marginTop: 8,
              }}
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p style={{ color: '#4a607a', fontSize: 13, textAlign: 'center', marginTop: 24 }}>
            No account?{' '}
            <Link href="/sign-up" style={{ color: '#00d4ff', textDecoration: 'none' }}>
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
