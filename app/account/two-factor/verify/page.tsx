'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/app/lib/auth-client'

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#fff',
  border: '1px solid #EBEBEB', borderRadius: '8px',
  color: '#111', padding: '16px 14px', fontSize: 24,
  fontWeight: 700, letterSpacing: '0.3em',
  outline: 'none', boxSizing: 'border-box',
  textAlign: 'center', transition: 'border-color 0.15s',
  fontFamily: 'monospace',
}

export default function TwoFactorVerifyPage() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [mode, setMode] = useState<'totp' | 'backup'>('totp')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const result = mode === 'totp'
      ? await authClient.twoFactor.verifyTotp({ code })
      : await authClient.twoFactor.verifyBackupCode({ code })

    if (result.error) {
      setError(result.error.message ?? 'Invalid code')
      setLoading(false)
      return
    }

    router.push('/templates')
  }

  const isTotp = mode === 'totp'
  const isValid = isTotp ? code.length === 6 : code.length >= 8

  return (
    <main style={{
      background: '#fff', minHeight: '100vh',
      display: 'flex', flexDirection: 'column',
      fontFamily: 'var(--font-jakarta), sans-serif',
    }}>
      <nav className="dtv-page-nav" style={{
        display: 'flex', alignItems: 'center',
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
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: '#FFF0F0', margin: '0 auto 16px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24,
            }}>
              🔐
            </div>
            <h1 style={{ color: '#111', fontSize: 24, fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
              Two-factor auth
            </h1>
            <p style={{ color: '#555', fontSize: 14, margin: 0, lineHeight: 1.6 }}>
              {isTotp
                ? 'Enter the 6-digit code from your authenticator app.'
                : 'Enter one of your backup codes.'}
            </p>
          </div>

          <div style={{ border: '1px solid #EBEBEB', borderRadius: 12, padding: 32 }}>
            <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <input
                type={isTotp ? 'text' : 'text'}
                inputMode={isTotp ? 'numeric' : 'text'}
                placeholder={isTotp ? '000000' : 'backup-code'}
                value={code}
                onChange={e => {
                  const val = isTotp
                    ? e.target.value.replace(/\D/g, '').slice(0, 6)
                    : e.target.value.trim()
                  setCode(val)
                }}
                maxLength={isTotp ? 6 : undefined}
                required
                autoFocus
                style={{
                  ...inputStyle,
                  fontSize: isTotp ? 24 : 16,
                  letterSpacing: isTotp ? '0.3em' : '0.05em',
                }}
                onFocus={e => (e.target.style.borderColor = '#FF2020')}
                onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
              />

              {error && (
                <div style={{
                  color: '#DC2626', fontSize: 13,
                  background: '#FEF2F2', border: '1px solid #FECACA',
                  borderRadius: 6, padding: '10px 12px',
                }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !isValid}
                style={{
                  width: '100%',
                  background: (loading || !isValid) ? '#F7A0A0' : '#FF2020',
                  color: '#fff', border: 'none', borderRadius: 8,
                  padding: '14px', fontSize: 15, fontWeight: 700,
                  cursor: (loading || !isValid) ? 'not-allowed' : 'pointer',
                  transition: 'background 0.15s',
                  boxShadow: (loading || !isValid) ? 'none' : '0 4px 16px rgba(255,32,32,0.24)',
                }}
              >
                {loading ? 'Verifying…' : 'Verify →'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <button
                onClick={() => { setMode(isTotp ? 'backup' : 'totp'); setCode(''); setError('') }}
                style={{
                  background: 'none', border: 'none', color: '#FF2020',
                  fontSize: 13, fontWeight: 600, cursor: 'pointer',
                }}
              >
                {isTotp ? 'Use a backup code instead' : 'Use authenticator app instead'}
              </button>
            </div>
          </div>

          <p style={{ textAlign: 'center', color: '#999', fontSize: 13, marginTop: 24 }}>
            <Link href="/sign-in" style={{ color: '#555', textDecoration: 'none' }}>
              ← Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
