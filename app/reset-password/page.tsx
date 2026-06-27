'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/app/lib/auth-client'

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#fff',
  border: '1px solid #EBEBEB', borderRadius: '8px',
  color: '#111', padding: '12px 14px', fontSize: 14,
  outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
}

const labelStyle: React.CSSProperties = {
  display: 'block', color: '#555', fontSize: 12,
  fontWeight: 600, letterSpacing: '0.04em',
  textTransform: 'uppercase', marginBottom: 8,
}

const primaryBtnStyle = (disabled: boolean): React.CSSProperties => ({
  width: '100%', background: disabled ? '#F7A0A0' : '#FF2020',
  color: '#fff', border: 'none', borderRadius: '8px',
  padding: '14px', fontSize: 15, fontWeight: 700,
  letterSpacing: '-0.01em', cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'background 0.15s', boxShadow: '0 4px 16px rgba(255,32,32,0.24)',
})

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) setError('Invalid or missing reset token. Request a new link.')
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)

    const { error: authError } = await authClient.resetPassword({
      newPassword: password,
      token: token!,
    })

    setLoading(false)

    if (authError) {
      setError(authError.message ?? 'Reset failed. The link may have expired.')
      return
    }

    setDone(true)
    setTimeout(() => router.push('/sign-in'), 3000)
  }

  return (
    <div style={{
      background: '#fff', border: '1px solid #EBEBEB',
      borderRadius: '12px', padding: '32px',
    }}>
      {done ? (
        <div style={{
          color: '#166534', fontSize: 14,
          background: '#F0FDF4', border: '1px solid #BBF7D0',
          borderRadius: '8px', padding: '16px', textAlign: 'center', lineHeight: 1.6,
        }}>
          <strong>Password updated.</strong>
          <br />
          Redirecting to sign in…
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={labelStyle}>New password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={8}
              autoFocus
              autoComplete="new-password"
              disabled={!token}
              style={inputStyle}
              onFocus={e => (e.target.style.borderColor = '#FF2020')}
              onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
            />
          </div>
          <div>
            <label style={labelStyle}>Confirm password</label>
            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              disabled={!token}
              style={inputStyle}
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
              {error}{' '}
              {(error.includes('expired') || error.includes('Invalid') || error.includes('missing')) && (
                <Link href="/forgot-password" style={{ color: '#DC2626', fontWeight: 600 }}>
                  Request new link
                </Link>
              )}
            </div>
          )}

          <button type="submit" disabled={loading || !token} style={primaryBtnStyle(loading || !token)}>
            {loading ? 'Updating…' : 'Set new password →'}
          </button>
        </form>
      )}

      <p style={{ color: '#999', fontSize: 13, textAlign: 'center', marginTop: 24, marginBottom: 0 }}>
        <Link href="/sign-in" style={{ color: '#FF2020', textDecoration: 'none', fontWeight: 600 }}>
          ← Back to sign in
        </Link>
      </p>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <main style={{
      background: '#fff', minHeight: '100vh',
      display: 'flex', flexDirection: 'column',
      fontFamily: 'var(--font-jakarta), sans-serif',
    }}>
      <nav className="dtv-page-nav" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '56px',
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
            Set new password
          </h1>
          <p style={{ color: '#555', fontSize: 14, margin: '0 0 32px', lineHeight: 1.6 }}>
            Choose a strong password — at least 8 characters.
          </p>

          <Suspense fallback={
            <div style={{
              background: '#fff', border: '1px solid #EBEBEB',
              borderRadius: '12px', padding: '32px',
              color: '#999', fontSize: 14, textAlign: 'center',
            }}>
              Loading…
            </div>
          }>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </main>
  )
}
