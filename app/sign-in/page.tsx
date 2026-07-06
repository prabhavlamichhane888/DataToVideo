'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/app/lib/auth-client'
import { startAuthentication } from '@simplewebauthn/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const COPY = {
  heading: 'Sign in',
  subtext: 'Welcome back. Enter your details to continue.',
  googleBtn: 'Continue with Google',
  magicLinkBtn: 'Email magic link',
  magicSentPrefix: 'Check your email — link sent to',
  magicDifferentEmail: 'Use different email',
  magicLinkSendingBtn: 'Sending…',
  magicLinkSubmitBtn: 'Send magic link →',
  magicEmailPlaceholder: 'you@example.com',
  divider: 'or',
  submitBtn: 'Sign in →',
  submittingBtn: 'Signing in…',
  footerText: 'No account?',
  footerLink: 'Sign up',
  footerLinkHref: '/sign-up',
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

function MagicLinkIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4l6 6M14 10l6-6M10 14l-6 6M20 20l-6-6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  )
}

const Logo = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" className="shrink-0">
    <rect width="32" height="32" rx="7" fill="#FF2020"/>
    <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
  </svg>
)

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInPageInner />
    </Suspense>
  )
}

function SignInPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailVerified = searchParams.get('verified') === '1'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [magicMode, setMagicMode] = useState(false)
  const [magicEmail, setMagicEmail] = useState('')
  const [magicSent, setMagicSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [unverifiedEmail, setUnverifiedEmail] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [resendSent, setResendSent] = useState(false)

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
      if (authError.code === 'EMAIL_NOT_VERIFIED' || /not verified/i.test(authError.message ?? '')) {
        setUnverifiedEmail(email)
      }
      setError(authError.message ?? 'Sign in failed')
      setLoading(false)
      return
    }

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
      const optionsRes = await fetch('/api/passkeys/auth-options', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!optionsRes.ok) throw new Error('Failed to get passkey options')

      const authResponse = await startAuthentication(await optionsRes.json())

      const verifyRes = await fetch('/api/passkeys/auth-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authResponse),
      })
      if (!verifyRes.ok) {
        const { error: err } = await verifyRes.json()
        throw new Error(err ?? 'Passkey verification failed')
      }

      const verifyData = await verifyRes.json()
      if (verifyData.requiresTwoFactor) {
        router.push('/account/two-factor/verify?from=passkey')
        return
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

  void handlePasskey // referenced to avoid unused-var lint warning

  const handleResendVerification = async () => {
    setResendLoading(true)
    await authClient.sendVerificationEmail({ email: unverifiedEmail, callbackURL: '/sign-in?verified=1' })
    setResendLoading(false)
    setResendSent(true)
  }

  return (
    <main className="bg-white min-h-screen flex flex-col antialiased">
      {/* Nav */}
      <nav className="px-8 h-14 flex items-center justify-between border-b border-[#EBEBEB] max-sm:px-4">
        <Link
          href="/"
          className="flex items-center gap-[9px] font-extrabold text-base text-[#111] tracking-[-0.03em] no-underline"
        >
          <Logo />
          Data<span className="text-brand">To</span>Video
        </Link>
      </nav>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[400px]">
          {emailVerified && (
            <div className="text-[#166534] text-[13px] bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg px-4 py-3.5 mb-6">
              Email verified! Sign in to continue.
            </div>
          )}
          <h1 className="text-[28px] font-extrabold text-[#0A0A0A] tracking-[-0.03em] mb-2">
            {COPY.heading}
          </h1>
          <p className="text-sm text-[#555] leading-[1.6] mb-8">
            {COPY.subtext}
          </p>

          <div className="border border-[#EBEBEB] rounded-xl p-8 max-[480px]:p-6 max-[360px]:p-5">
            {/* Social + magic link */}
            <div className="flex flex-col gap-2.5 mb-6">
              <Button
                variant="outline"
                className="w-full gap-2.5 font-semibold border-[#EBEBEB] text-[#111] hover:border-[#999]"
                onClick={() => handleSocial('google')}
              >
                <GoogleIcon /> {COPY.googleBtn}
              </Button>
              {/* Magic link disabled for now
              <Button
                variant="outline"
                className="w-full gap-2.5 font-semibold border-[#EBEBEB] text-[#111] hover:border-[#999]"
                onClick={() => { setMagicMode(m => !m); setMagicSent(false); setError('') }}
              >
                <MagicLinkIcon /> {COPY.magicLinkBtn}
              </Button>
              */}
            </div>

            {/* Magic link flow — disabled for now
            {magicMode && (
              magicSent ? (
                <div className="text-[#166534] text-[13px] bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg px-4 py-3.5 mb-6 text-center">
                  {COPY.magicSentPrefix} <strong>{magicEmail}</strong>
                  <br />
                  <button
                    onClick={() => { setMagicSent(false); setMagicEmail('') }}
                    className="mt-2.5 bg-transparent border-none text-[#166534] cursor-pointer text-xs font-semibold underline"
                  >
                    {COPY.magicDifferentEmail}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleMagicLink} className="flex flex-col gap-3 mb-6">
                  <Input
                    type="email"
                    placeholder={COPY.magicEmailPlaceholder}
                    value={magicEmail}
                    onChange={e => setMagicEmail(e.target.value)}
                    required
                  />
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-brand hover:bg-brand-dark text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:opacity-60"
                  >
                    {loading ? COPY.magicLinkSendingBtn : COPY.magicLinkSubmitBtn}
                  </Button>
                </form>
              )
            )}
            */}

            {/* Divider */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 h-px bg-[#EBEBEB]" />
              <span className="text-[#999] text-xs">{COPY.divider}</span>
              <div className="flex-1 h-px bg-[#EBEBEB]" />
            </div>

            {/* Password form */}
            <form onSubmit={handlePasswordSignIn} className="flex flex-col gap-4">
              <div>
                <label className="block text-[11px] font-bold tracking-[0.1em] uppercase text-[#555] mb-2">
                  Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[11px] font-bold tracking-[0.1em] uppercase text-[#555]">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-brand text-xs no-underline hover:underline">
                    Forgot?
                  </Link>
                </div>
                <Input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="text-[#DC2626] text-[13px] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2.5">
                  {unverifiedEmail ? (
                    <div>
                      <p className="mb-2">Email not verified. Check your inbox or resend the link.</p>
                      {resendSent ? (
                        <p className="text-[#166534] font-semibold">Verification email sent!</p>
                      ) : (
                        <button
                          onClick={handleResendVerification}
                          disabled={resendLoading}
                          className="font-semibold underline bg-transparent border-none cursor-pointer text-[#DC2626] disabled:opacity-50"
                        >
                          {resendLoading ? 'Sending…' : 'Resend verification email →'}
                        </button>
                      )}
                    </div>
                  ) : error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="h-auto py-3.5 mt-2 bg-brand hover:bg-brand-dark text-white text-[15px] font-bold tracking-[-0.01em] shadow-[0_4px_16px_rgba(255,32,32,0.24)] hover:-translate-y-px disabled:opacity-60"
              >
                {loading ? COPY.submittingBtn : COPY.submitBtn}
              </Button>
            </form>

            <p className="text-[#999] text-[13px] text-center mt-6 mb-0">
              {COPY.footerText}{' '}
              <Link href={COPY.footerLinkHref} className="text-brand font-semibold no-underline hover:underline">
                {COPY.footerLink}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
