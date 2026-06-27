'use client'

import { useState } from 'react'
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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error: authError } = await authClient.requestPasswordReset({
      email,
      redirectTo: '/reset-password',
    })

    setLoading(false)

    if (authError) {
      setError(authError.message ?? 'Something went wrong')
      return
    }

    // Always show success — avoids user enumeration
    setSent(true)
  }

  return (
    <main style={{
      background: '#fff', minHeight: '100vh',
      display: 'flex', flexDirection: 'column',
      fontFamily: 'var(--font-jakarta), sans-serif',
    }}>
      <style>{`
        .auth-nav { padding: 0 32px; }
        .auth-card { padding: 32px; }
        @media (max-width: 640px) { .auth-nav { padding: 0 16px; } }
        @media (max-width: 480px) { .auth-card { padding: 24px 20px; } }
      `}</style>
      <nav className="auth-nav" style={{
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
            Forgot password
          </h1>
          <p style={{ color: '#555', fontSize: 14, margin: '0 0 32px', lineHeight: 1.6 }}>
            Enter your email and we&apos;ll send a reset link.
          </p>

          <div className="auth-card" style={{
            background: '#fff', border: '1px solid #EBEBEB',
            borderRadius: '12px',
          }}>
            {sent ? (
              <div style={{
                color: '#166534', fontSize: 14,
                background: '#F0FDF4', border: '1px solid #BBF7D0',
                borderRadius: '8px', padding: '16px', textAlign: 'center', lineHeight: 1.6,
              }}>
                <strong>Check your email</strong>
                <br />
                If <strong>{email}</strong> has an account, a reset link is on its way. Check spam if you don&apos;t see it.
                <br />
                <button
                  onClick={() => { setSent(false); setEmail('') }}
                  style={{ marginTop: 12, background: 'none', border: 'none', color: '#166534', cursor: 'pointer', fontSize: 12, fontWeight: 600, textDecoration: 'underline' }}
                >
                  Try different email
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoFocus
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
                    {error}
                  </div>
                )}

                <button type="submit" disabled={loading} style={primaryBtnStyle(loading)}>
                  {loading ? 'Sending…' : 'Send reset link →'}
                </button>
              </form>
            )}

            <p style={{ color: '#999', fontSize: 13, textAlign: 'center', marginTop: 24, marginBottom: 0 }}>
              <Link href="/sign-in" style={{ color: '#FF2020', textDecoration: 'none', fontWeight: 600 }}>
                ← Back to sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
