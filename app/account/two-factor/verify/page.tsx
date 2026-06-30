// MVP: 2FA disabled — redirect to account settings
import { redirect } from 'next/navigation'

export default function TwoFactorVerifyPage() {
  redirect('/account')
}

/* ── ORIGINAL CODE (re-enable when 2FA is ready) ────────────────────────────
'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/app/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function TwoFactorVerifyPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const fromPasskey = searchParams.get('from') === 'passkey'
  const [code, setCode] = useState('')
  const [mode, setMode] = useState<'totp' | 'backup'>('totp')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (fromPasskey && mode === 'totp') {
      const res = await fetch('/api/passkeys/totp-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Invalid code')
        setLoading(false)
        return
      }
      router.push('/templates')
      return
    }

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
    <main className="min-h-screen flex flex-col bg-white">
      <nav className="dtv-page-nav flex items-center h-14 border-b border-neutral-200">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-base text-neutral-900 tracking-tight no-underline">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" className="shrink-0">
            <rect width="32" height="32" rx="7" fill="#FF2020"/>
            <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
          </svg>
          Data<span className="text-brand">To</span>Video
        </Link>
      </nav>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[380px]">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-full bg-red-50 mx-auto mb-4 flex items-center justify-center text-2xl">🔐</div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 mb-2">Two-factor auth</h1>
            <p className="text-sm text-neutral-500 leading-relaxed">
              {isTotp ? 'Enter the 6-digit code from your authenticator app.' : 'Enter one of your backup codes.'}
            </p>
          </div>

          <div className="border border-neutral-200 rounded-xl p-8">
            <form onSubmit={handleVerify} className="flex flex-col gap-4">
              <Input
                type="text" inputMode={isTotp ? 'numeric' : 'text'}
                placeholder={isTotp ? '000000' : 'backup-code'}
                value={code}
                onChange={e => { const val = isTotp ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value.trim(); setCode(val) }}
                maxLength={isTotp ? 6 : undefined} required autoFocus
                className={`text-center font-bold font-mono ${isTotp ? 'text-2xl tracking-[0.3em]' : 'text-base tracking-[0.05em]'} h-14`}
              />
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 text-red-600 text-sm">{error}</div>
              )}
              <Button type="submit" disabled={loading || !isValid} className="w-full h-11 bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none">
                {loading ? 'Verifying…' : 'Verify →'}
              </Button>
            </form>

            <div className="text-center mt-5">
              <button
                onClick={() => { setMode(isTotp ? 'backup' : 'totp'); setCode(''); setError('') }}
                className="bg-transparent border-0 text-brand text-sm font-semibold cursor-pointer"
              >
                {isTotp ? 'Use a backup code instead' : 'Use authenticator app instead'}
              </button>
            </div>
          </div>

          <p className="text-center text-neutral-400 text-sm mt-6">
            <Link href="/sign-in" className="text-neutral-500 no-underline">← Back to sign in</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
──────────────────────────────────────────────────────────────────────────── */
