// MVP: 2FA disabled — redirect to account settings
import { redirect } from 'next/navigation'

export default function TwoFactorSetupPage() {
  redirect('/account')
}

/* ── ORIGINAL CODE (re-enable when 2FA is ready) ────────────────────────────
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient, useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Step = 'password' | 'scan' | 'backup-codes'

const STEPS: Step[] = ['password', 'scan', 'backup-codes']

function ErrorBox({ message }: { message: string }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 text-red-600 text-sm">
      {message}
    </div>
  )
}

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
    const url = new URL(data.totpURI)
    setSecret(url.searchParams.get('secret') ?? '')
    setBackupCodes(data.backupCodes ?? [])
    setStep('scan')
    setLoading(false)
  }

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
    <main className="min-h-screen flex flex-col bg-white">
      <nav className="dtv-page-nav flex items-center justify-between h-14 border-b border-neutral-200">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-extrabold text-base text-neutral-900 tracking-tight no-underline"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" className="shrink-0">
            <rect width="32" height="32" rx="7" fill="#FF2020"/>
            <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
          </svg>
          Data<span className="text-brand">To</span>Video
        </Link>
        <div className="flex items-center gap-2.5">
          <Link href="/account" className="text-neutral-500 text-sm no-underline">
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

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[440px]">

          <div className="flex gap-2 mb-8">
            {STEPS.map((s, i) => {
              const currentIdx = STEPS.indexOf(step)
              const isDone = currentIdx > i
              const isActive = step === s
              return (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold ${
                    isActive ? 'bg-brand' : isDone ? 'bg-neutral-900' : 'bg-neutral-200'
                  }`}>
                    {i + 1}
                  </div>
                  {i < 2 && <div className="w-6 h-px bg-neutral-200" />}
                </div>
              )
            })}
          </div>

          {step === 'password' && (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 mb-2">Enable two-factor auth</h1>
              <p className="text-sm text-neutral-500 mb-6 leading-relaxed">Confirm your password to begin 2FA setup.</p>
              <div className="border border-neutral-200 rounded-xl p-8">
                <form onSubmit={handleEnable} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">Current password</label>
                    <Input type="password" value={password} required onChange={e => setPassword(e.target.value)} className="h-11" />
                  </div>
                  {error && <ErrorBox message={error} />}
                  <Button type="submit" disabled={loading} className="w-full h-11 bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none">
                    {loading ? 'Verifying…' : 'Continue →'}
                  </Button>
                </form>
              </div>
            </>
          )}

          {step === 'scan' && (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 mb-2">Add to authenticator</h1>
              <p className="text-sm text-neutral-500 mb-6 leading-relaxed">
                Open your authenticator app (Google Authenticator, Authy, 1Password) and add this account manually.
              </p>
              <div className="border border-neutral-200 rounded-xl p-8">
                <div className="mb-6">
                  <p className="text-xs font-semibold text-neutral-500 tracking-widest uppercase mb-2">Secret key</p>
                  <div className="bg-neutral-100 rounded-lg px-4 py-3.5 flex items-center justify-between gap-3">
                    <code className="text-[13px] tracking-[0.1em] break-all text-neutral-900">{secret}</code>
                    <Button type="button" variant="outline" size="sm" onClick={copySecret} className={`shrink-0 ${copied ? 'bg-neutral-900 text-white border-neutral-900' : ''}`}>
                      {copied ? 'Copied!' : 'Copy'}
                    </Button>
                  </div>
                  <p className="text-neutral-400 text-xs mt-2">Issuer: <strong>DataToVideo</strong> · Algorithm: SHA1 · Digits: 6 · Period: 30s</p>
                </div>
                <a href={totpUri} className="block text-center mb-6 text-brand text-[13px] font-semibold no-underline">
                  Open in authenticator app →
                </a>
                <form onSubmit={handleVerify} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">Verify — enter 6-digit code</label>
                    <Input
                      type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="000000"
                      value={verifyCode} onChange={e => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required className="text-center tracking-[0.3em] text-xl font-bold h-14 font-mono"
                    />
                  </div>
                  {error && <ErrorBox message={error} />}
                  <Button type="submit" disabled={loading || verifyCode.length !== 6} className="w-full h-11 bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none">
                    {loading ? 'Verifying…' : 'Enable 2FA →'}
                  </Button>
                </form>
              </div>
            </>
          )}

          {step === 'backup-codes' && (
            <>
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 mb-2">Save your backup codes</h1>
              <p className="text-sm text-neutral-500 mb-6 leading-relaxed">
                2FA is enabled. Store these backup codes somewhere safe — each can only be used once if you lose access to your authenticator.
              </p>
              <div className="border border-neutral-200 rounded-xl p-8">
                <div className="grid grid-cols-2 gap-2 mb-6">
                  {backupCodes.map(code => (
                    <code key={code} className="bg-neutral-100 rounded-md px-3 py-2.5 text-[13px] tracking-[0.08em] text-neutral-900 text-center">
                      {code}
                    </code>
                  ))}
                </div>
                <Button type="button" variant="outline" className="w-full h-11 mb-3" onClick={async () => { await navigator.clipboard.writeText(backupCodes.join('\n')) }}>
                  Copy all codes
                </Button>
                <Button type="button" onClick={() => router.push('/dashboard')} className="w-full h-11 bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)]">
                  Done — go to dashboard →
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
──────────────────────────────────────────────────────────────────────────── */
