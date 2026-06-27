'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient, useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'

type Step = 'password' | 'scan' | 'backup-codes'

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#fff',
  border: '1px solid #EBEBEB', borderRadius: '8px',
  color: '#111', padding: '12px 14px', fontSize: 14,
  outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
  fontFamily: 'var(--font-jakarta), sans-serif',
}

const primaryBtn = (disabled: boolean): React.CSSProperties => ({
  width: '100%', background: disabled ? '#F7A0A0' : '#FF2020',
  color: '#fff', border: 'none', borderRadius: '8px',
  padding: '14px', fontSize: 15, fontWeight: 700,
  cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'background 0.15s',
  boxShadow: disabled ? 'none' : '0 4px 16px rgba(255,32,32,0.24)',
})

export default function TwoFactorSetupPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [step, setStep] = useState<Step>('password')
  const [password, setPassword] = useState('')
  const [totpUri, setTotpUri] = useState('')
  const [secret, setSecret] = useState('')
  const [verifyCode, setVerifyCode] = useState('')
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // Step 1: initiate 2FA setup with current password
  const handleEnable = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { data, error: err } = await authClient.twoFactor.enable({ password })

    if (err || !data) {
      setError(err?.message ?? '2FA enable failed')
      setLoading(false)
      return
    }

    setTotpUri(data.totpURI)
    // Extract secret from TOTP URI: otpauth://totp/...?secret=BASE32&...
    const url = new URL(data.totpURI)
    setSecret(url.searchParams.get('secret') ?? '')
    setBackupCodes(data.backupCodes ?? [])
    setStep('scan')
    setLoading(false)
  }

  // Step 2: verify the TOTP code to confirm setup
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error: err } = await authClient.twoFactor.verifyTotp({ code: verifyCode })

    if (err) {
      setError(err.message ?? 'Invalid code')
      setLoading(false)
      return
    }

    setStep('backup-codes')
    setLoading(false)
  }

  const copySecret = async () => {
    await navigator.clipboard.writeText(secret)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/account" style={{ color: '#555', fontSize: 14, textDecoration: 'none' }}>
            ← Account
          </Link>
          {session && (
            <UserMenu
              name={session.user.name ?? null}
              email={session.user.email}
              image={session.user.image ?? null}
            />
          )}
        </div>
      </nav>

      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '40px 24px',
      }}>
        <div style={{ width: '100%', maxWidth: 440 }}>

          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
            {(['password', 'scan', 'backup-codes'] as Step[]).map((s, i) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 24, height: 24, borderRadius: '50%',
                  background: step === s ? '#FF2020' : (
                    ['password', 'scan', 'backup-codes'].indexOf(step) > i ? '#111' : '#EBEBEB'
                  ),
                  color: '#fff', fontSize: 11, fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {i + 1}
                </div>
                {i < 2 && <div style={{ width: 24, height: 1, background: '#EBEBEB' }} />}
              </div>
            ))}
          </div>

          {/* Step 1: Enter password */}
          {step === 'password' && (
            <>
              <h1 style={{ color: '#111', fontSize: 24, fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
                Enable two-factor auth
              </h1>
              <p style={{ color: '#555', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
                Confirm your password to begin 2FA setup.
              </p>
              <div style={{ border: '1px solid #EBEBEB', borderRadius: 12, padding: 32 }}>
                <form onSubmit={handleEnable} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={{
                      display: 'block', color: '#555', fontSize: 12,
                      fontWeight: 600, letterSpacing: '0.04em',
                      textTransform: 'uppercase', marginBottom: 8,
                    }}>
                      Current password
                    </label>
                    <input
                      type="password" value={password} required
                      onChange={e => setPassword(e.target.value)}
                      style={inputStyle}
                      onFocus={e => (e.target.style.borderColor = '#FF2020')}
                      onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                    />
                  </div>
                  {error && <ErrorBox message={error} />}
                  <button type="submit" disabled={loading} style={primaryBtn(loading)}>
                    {loading ? 'Verifying…' : 'Continue →'}
                  </button>
                </form>
              </div>
            </>
          )}

          {/* Step 2: Scan QR / enter secret */}
          {step === 'scan' && (
            <>
              <h1 style={{ color: '#111', fontSize: 24, fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
                Add to authenticator
              </h1>
              <p style={{ color: '#555', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
                Open your authenticator app (Google Authenticator, Authy, 1Password) and add this account manually.
              </p>
              <div style={{ border: '1px solid #EBEBEB', borderRadius: 12, padding: 32 }}>
                {/* Secret key box */}
                <div style={{ marginBottom: 24 }}>
                  <p style={{
                    color: '#555', fontSize: 12, fontWeight: 600,
                    letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 8,
                  }}>
                    Secret key
                  </p>
                  <div style={{
                    background: '#F5F5F5', borderRadius: 8, padding: '14px 16px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                  }}>
                    <code style={{ fontSize: 13, letterSpacing: '0.1em', wordBreak: 'break-all', color: '#111' }}>
                      {secret}
                    </code>
                    <button
                      onClick={copySecret}
                      style={{
                        flexShrink: 0, background: copied ? '#111' : '#fff',
                        color: copied ? '#fff' : '#111',
                        border: '1px solid #EBEBEB', borderRadius: 6,
                        padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                        transition: 'all 0.15s', whiteSpace: 'nowrap',
                      }}
                    >
                      {copied ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p style={{ color: '#999', fontSize: 12, marginTop: 8 }}>
                    Issuer: <strong>DataToVideo</strong> · Algorithm: SHA1 · Digits: 6 · Period: 30s
                  </p>
                </div>

                {/* Open in app link (works on mobile) */}
                <a
                  href={totpUri}
                  style={{
                    display: 'block', textAlign: 'center', marginBottom: 24,
                    color: '#FF2020', fontSize: 13, fontWeight: 600, textDecoration: 'none',
                  }}
                >
                  Open in authenticator app →
                </a>

                {/* Verify code */}
                <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={{
                      display: 'block', color: '#555', fontSize: 12,
                      fontWeight: 600, letterSpacing: '0.04em',
                      textTransform: 'uppercase', marginBottom: 8,
                    }}>
                      Verify — enter 6-digit code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      placeholder="000000"
                      value={verifyCode}
                      onChange={e => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                      style={{ ...inputStyle, textAlign: 'center', letterSpacing: '0.3em', fontSize: 20, fontWeight: 700 }}
                      onFocus={e => (e.target.style.borderColor = '#FF2020')}
                      onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                    />
                  </div>
                  {error && <ErrorBox message={error} />}
                  <button
                    type="submit"
                    disabled={loading || verifyCode.length !== 6}
                    style={primaryBtn(loading || verifyCode.length !== 6)}
                  >
                    {loading ? 'Verifying…' : 'Enable 2FA →'}
                  </button>
                </form>
              </div>
            </>
          )}

          {/* Step 3: Save backup codes */}
          {step === 'backup-codes' && (
            <>
              <h1 style={{ color: '#111', fontSize: 24, fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
                Save your backup codes
              </h1>
              <p style={{ color: '#555', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
                2FA is enabled. Store these backup codes somewhere safe — each can only be used once if you lose access to your authenticator.
              </p>
              <div style={{ border: '1px solid #EBEBEB', borderRadius: 12, padding: 32 }}>
                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr',
                  gap: 8, marginBottom: 24,
                }}>
                  {backupCodes.map(code => (
                    <code key={code} style={{
                      background: '#F5F5F5', borderRadius: 6, padding: '10px 12px',
                      fontSize: 13, letterSpacing: '0.08em', color: '#111', textAlign: 'center',
                    }}>
                      {code}
                    </code>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(backupCodes.join('\n'))
                  }}
                  style={{
                    width: '100%', background: '#F5F5F5', color: '#111',
                    border: '1px solid #EBEBEB', borderRadius: 8,
                    padding: '12px', fontSize: 14, fontWeight: 600,
                    cursor: 'pointer', marginBottom: 12,
                  }}
                >
                  Copy all codes
                </button>
                <button
                  onClick={() => router.push('/dashboard')}
                  style={primaryBtn(false)}
                >
                  Done — go to dashboard →
                </button>
              </div>
            </>
          )}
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
      borderRadius: 6, padding: '10px 12px',
    }}>
      {message}
    </div>
  )
}
