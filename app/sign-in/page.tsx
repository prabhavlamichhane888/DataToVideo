'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/app/lib/auth-client'
import { startAuthentication } from '@simplewebauthn/browser'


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

const socialBtnStyle: React.CSSProperties = {
  width: '100%', background: '#fff', color: '#111',
  border: '1px solid #EBEBEB', borderRadius: '8px',
  padding: '12px', fontSize: 14, fontWeight: 600,
  cursor: 'pointer', display: 'flex', alignItems: 'center',
  justifyContent: 'center', gap: 10, transition: 'border-color 0.15s',
}

function MagicLinkIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4l6 6M14 10l6-6M10 14l-6 6M20 20l-6-6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  )
}

// function GitHubIcon() {
//   return (
//     <svg width="18" height="18" viewBox="0 0 24 24" fill="#111">
//       <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
//     </svg>
//   )
// }

// function PasskeyIcon() {
//   return (
//     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
//       <circle cx="8" cy="8" r="4"/>
//       <path d="M16 8h6M19 5v6"/>
//       <path d="M2 20v-1a4 4 0 0 1 4-4h6"/>
//     </svg>
//   )
// }

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [magicMode, setMagicMode] = useState(false)
  const [magicEmail, setMagicEmail] = useState('')
  const [magicSent, setMagicSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { data, error: authError } = await authClient.signIn.email({
      email,
      password,
      callbackURL: '/dashboard',
    })

    if (authError) {
      setError(authError.message ?? 'Sign in failed')
      setLoading(false)
      return
    }

    // twoFactorClient intercepts: redirect to verify page when 2FA is required
    if ((data as Record<string, unknown> | null)?.twoFactorRedirect) {
      router.push('/account/two-factor/verify')
      return
    }

    router.push('/templates')
  }

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error: authError } = await authClient.signIn.magicLink({
      email: magicEmail,
      callbackURL: '/dashboard',
    })

    if (authError) {
      setError(authError.message ?? 'Failed to send magic link')
      setLoading(false)
      return
    }

    setMagicSent(true)
    setLoading(false)
  }

  const handleSocial = async (provider: 'google' | 'github') => {
    setError('')
    await authClient.signIn.social({ provider, callbackURL: '/dashboard' })
  }

  const handlePasskey = async () => {
    setError('')
    setLoading(true)
    try {
      // 1. Get authentication challenge from server
      const optionsRes = await fetch('/api/passkeys/auth-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!optionsRes.ok) throw new Error('Failed to get passkey options')

      // 2. Trigger browser WebAuthn dialog
      const authResponse = await startAuthentication(await optionsRes.json())

      // 3. Verify credential and create session
      const verifyRes = await fetch('/api/passkeys/auth-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authResponse),
      })
      if (!verifyRes.ok) {
        const { error: err } = await verifyRes.json()
        throw new Error(err ?? 'Passkey verification failed')
      }

      router.push('/templates')
    } catch (e) {
      if ((e as Error).name === 'NotAllowedError') {
        setError('Passkey sign in was cancelled.')
      } else {
        setError((e as Error).message ?? 'Passkey sign in failed')
      }
    } finally {
      setLoading(false)
    }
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
        @media (max-width: 360px) { .auth-card { padding: 20px 16px; } }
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
            Sign in
          </h1>
          <p style={{ color: '#555', fontSize: 14, margin: '0 0 32px', lineHeight: 1.6 }}>
            Welcome back. Enter your details to continue.
          </p>

          <div className="auth-card" style={{
            background: '#fff', border: '1px solid #EBEBEB',
            borderRadius: '12px',
          }}>
            {/* Social + magic link */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
              <button
                onClick={() => handleSocial('google')}
                style={socialBtnStyle}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#999')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#EBEBEB')}
              >
                <GoogleIcon /> Continue with Google
              </button>
              <button
                onClick={() => { setMagicMode(m => !m); setMagicSent(false); setError('') }}
                style={socialBtnStyle}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#999')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#EBEBEB')}
              >
                <MagicLinkIcon /> Email magic link
              </button>
            </div>

            {/* Magic link flow */}
            {magicMode && (
              magicSent ? (
                <div style={{
                  color: '#166534', fontSize: 13,
                  background: '#F0FDF4', border: '1px solid #BBF7D0',
                  borderRadius: '8px', padding: '14px 16px', marginBottom: 24, textAlign: 'center',
                }}>
                  Check your email — link sent to <strong>{magicEmail}</strong>
                  <br />
                  <button
                    onClick={() => { setMagicSent(false); setMagicEmail('') }}
                    style={{ marginTop: 10, background: 'none', border: 'none', color: '#166534', cursor: 'pointer', fontSize: 12, fontWeight: 600, textDecoration: 'underline' }}
                  >
                    Use different email
                  </button>
                </div>
              ) : (
                <form onSubmit={handleMagicLink} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={magicEmail}
                    onChange={e => setMagicEmail(e.target.value)}
                    required
                    style={inputStyle}
                    onFocus={e => (e.target.style.borderColor = '#FF2020')}
                    onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                  />
                  <button type="submit" disabled={loading} style={{ ...primaryBtnStyle(loading), padding: '12px', fontSize: 14 }}>
                    {loading ? 'Sending…' : 'Send magic link →'}
                  </button>
                </form>
              )
            )}

            {/* Divider */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24,
            }}>
              <div style={{ flex: 1, height: 1, background: '#EBEBEB' }} />
              <span style={{ color: '#999', fontSize: 12 }}>or</span>
              <div style={{ flex: 1, height: 1, background: '#EBEBEB' }} />
            </div>

            {/* Password form */}
            <form onSubmit={handlePasswordSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  required style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
                  <Link href="/forgot-password" style={{ color: '#FF2020', fontSize: 12, textDecoration: 'none' }}>
                    Forgot?
                  </Link>
                </div>
                <input
                  type="password" value={password}
                  onChange={e => setPassword(e.target.value)}
                  required style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>
              {error && <ErrorBox message={error} />}
              <button type="submit" disabled={loading} style={primaryBtnStyle(loading)}>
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

function ErrorBox({ message }: { message: string }) {
  return (
    <div style={{
      color: '#DC2626', fontSize: 13,
      background: '#FEF2F2', border: '1px solid #FECACA',
      borderRadius: '6px', padding: '10px 12px',
    }}>
      {message}
    </div>
  )
}
