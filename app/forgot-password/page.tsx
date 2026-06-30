'use client'

import { useState } from 'react'
import Link from 'next/link'
import { authClient } from '@/app/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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
    <main className="min-h-screen flex flex-col bg-white font-[var(--font-jakarta),sans-serif]">
      <nav className="flex items-center justify-between h-14 px-8 border-b border-neutral-200 max-sm:px-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-extrabold text-base text-neutral-900 tracking-tight no-underline"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" className="shrink-0">
            <rect width="32" height="32" rx="7" fill="#FF2020"/>
            <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
          </svg>
          Data<span className="text-[#FF2020]">To</span>Video
        </Link>
      </nav>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <h1 className="text-[28px] font-extrabold tracking-tight text-neutral-900 mb-2">
            Forgot password
          </h1>
          <p className="text-sm text-neutral-500 mb-8 leading-relaxed">
            Enter your email and we&apos;ll send a reset link.
          </p>

          <div className="bg-white border border-neutral-200 rounded-xl p-8 max-[480px]:p-5">
            {sent ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center text-sm text-green-800 leading-relaxed">
                <strong>Check your email</strong>
                <br />
                If <strong>{email}</strong> has an account, a reset link is on its way. Check spam if you don&apos;t see it.
                <br />
                <button
                  onClick={() => { setSent(false); setEmail('') }}
                  className="mt-3 bg-transparent border-0 text-green-800 cursor-pointer text-xs font-semibold underline"
                >
                  Try different email
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoFocus
                    className="focus-visible:ring-[#FF2020] focus-visible:border-[#FF2020]"
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 text-red-600 text-sm">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#FF2020] hover:bg-[#e01c1c] disabled:bg-[#F7A0A0] text-white font-bold text-[15px] tracking-tight py-3.5 shadow-[0_4px_16px_rgba(255,32,32,0.24)] cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? 'Sending…' : 'Send reset link →'}
                </Button>
              </form>
            )}

            <p className="text-center text-xs text-neutral-400 mt-6 mb-0">
              <Link href="/sign-in" className="text-[#FF2020] no-underline font-semibold">
                ← Back to sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
