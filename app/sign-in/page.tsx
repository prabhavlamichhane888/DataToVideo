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
      background: '#fff', minHeight: '100vh',
      display: 'flex', flexDirection: 'column',
      fontFamily: 'var(--font-jakarta), sans-serif',
    }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 32px', height: '56px',
        borderBottom: '1px solid #EBEBEB',
      }}>
        <Link href="/" style={{
          display: 'flex', alignItems: 'center', gap: 9,
          fontWeight: 800, fontSize: 16, color: '#111',
          letterSpacing: '-0.03em', textDecoration: 'none',
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" style={{ flexShrink: 0 }}>
            <rect width="32" height="32" rx="7" fill="#FF2020"/>
            <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
          </svg>
          Data<span style={{ color: '#FF2020' }}>To</span>Video
        </Link>
      </nav>

      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '40px 24px',
      }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <h1 style={{
            color: '#111', fontSize: 28, fontWeight: 800,
            margin: '0 0 8px', letterSpacing: '-0.03em',
          }}>
            Sign in
          </h1>
          <p style={{ color: '#555', fontSize: 14, margin: '0 0 32px', lineHeight: 1.6 }}>
            Welcome back. Enter your details to continue.
          </p>

          <div style={{
            background: '#fff', border: '1px solid #EBEBEB',
            borderRadius: '12px', padding: '32px',
          }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{
                  display: 'block', color: '#555', fontSize: 12,
                  fontWeight: 600, letterSpacing: '0.04em',
                  textTransform: 'uppercase', marginBottom: 8,
                }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: '100%', background: '#fff',
                    border: '1px solid #EBEBEB', borderRadius: '8px',
                    color: '#111', padding: '12px 14px', fontSize: 14,
                    outline: 'none', boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>

              <div>
                <label style={{
                  display: 'block', color: '#555', fontSize: 12,
                  fontWeight: 600, letterSpacing: '0.04em',
                  textTransform: 'uppercase', marginBottom: 8,
                }}>
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    width: '100%', background: '#fff',
                    border: '1px solid #EBEBEB', borderRadius: '8px',
                    color: '#111', padding: '12px 14px', fontSize: 14,
                    outline: 'none', boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>

              {error && (
                <div style={{
                  color: '#DC2626', fontSize: 13,
                  background: '#FEF2F2', border: '1px solid #FECACA',
                  borderRadius: '6px', padding: '10px 12px',
                }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  background: loading ? '#F7A0A0' : '#FF2020',
                  color: '#fff', border: 'none', borderRadius: '8px',
                  padding: '14px', fontSize: 15, fontWeight: 700,
                  letterSpacing: '-0.01em',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'background 0.15s',
                  marginTop: 8,
                  boxShadow: '0 4px 16px rgba(255,32,32,0.24)',
                }}
              >
                {loading ? 'Signing in…' : 'Sign in →'}
              </button>
            </form>

            <p style={{ color: '#999', fontSize: 13, textAlign: 'center', marginTop: 24, marginBottom: 0 }}>
              No account?{' '}
              <Link href="/sign-up" style={{ color: '#FF2020', textDecoration: 'none', fontWeight: 600 }}>
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
