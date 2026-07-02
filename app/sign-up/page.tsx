'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { z } from 'zod'
import { authClient } from '@/app/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

// ── Copy ──────────────────────────────────────────────────────────────────────
const COPY = {
  heading: 'Create account',
  subtext: 'Start making comparison videos today.',
  googleBtn: 'Continue with Google',
  magicLinkBtn: 'Email magic link',
  magicSentPrefix: 'Check your email — link sent to',
  magicLinkSendingBtn: 'Sending…',
  magicLinkSubmitBtn: 'Send magic link →',
  magicEmailPlaceholder: 'you@example.com',
  divider: 'or',
  submitBtn: 'Create account →',
  submittingBtn: 'Creating account…',
  footerText: 'Already have an account?',
  footerLink: 'Sign in',
  footerLinkHref: '/sign-in',
  verifyHeading: 'Check your email',
  verifySubtext: "We sent a verification link to",
  verifyNote: "Click the link in the email to activate your account. It expires in 1 hour.",
  verifyWrongEmail: 'Wrong email?',
  verifyWrongEmailLink: 'Go back',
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

function friendlyAuthError(msg: string): string {
  if (/\[body\.email\]/i.test(msg)) return 'Enter a valid email address'
  if (/\[body\.password\]/i.test(msg)) return 'Password must be at least 8 characters'
  if (/\[body\.name\]/i.test(msg)) return 'Name is required'
  if (/user already exists/i.test(msg)) return 'An account with this email already exists'
  if (/email already exists/i.test(msg)) return 'An account with this email already exists'
  if (/invalid email/i.test(msg)) return 'Enter a valid email address'
  return 'Something went wrong. Please try again.'
}

type FieldKey = 'name' | 'email' | 'password'
type FieldErrors = Record<FieldKey, string>

const EMPTY_ERRORS: FieldErrors = { name: '', email: '', password: '' }

const signUpSchema = z.object({
  name: z.string().min(1, 'Name is required').min(2, 'Name must be at least 2 characters'),
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').min(8, 'Password must be at least 8 characters'),
})

function validateField(key: FieldKey, value: string): string {
  const result = signUpSchema.shape[key].safeParse(value)
  return result.success ? '' : result.error.issues[0].message
}

function validateAll(name: string, email: string, password: string): FieldErrors {
  const result = signUpSchema.safeParse({ name, email, password })
  if (result.success) return EMPTY_ERRORS
  const flat = result.error.flatten().fieldErrors
  return {
    name: flat.name?.[0] ?? '',
    email: flat.email?.[0] ?? '',
    password: flat.password?.[0] ?? '',
  }
}

export default function SignUpPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(EMPTY_ERRORS)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [magicMode, setMagicMode] = useState(false)
  const [magicEmail, setMagicEmail] = useState('')
  const [magicSent, setMagicSent] = useState(false)
  const [verificationSent, setVerificationSent] = useState(false)
  const [verifiedEmail, setVerifiedEmail] = useState('')

  const handleBlur = (key: FieldKey, value: string) => {
    const msg = validateField(key, value)
    setFieldErrors(prev => ({ ...prev, [key]: msg }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const errs = validateAll(name, email, password)
    if (Object.values(errs).some(Boolean)) {
      setFieldErrors(errs)
      return
    }
    setFieldErrors(EMPTY_ERRORS)
    setLoading(true)
    const { error: authError } = await authClient.signUp.email({ name, email, password, callbackURL: '/sign-in?verified=1' })
    if (authError) {
      setError(friendlyAuthError(authError.message ?? ''))
      setLoading(false)
      return
    }
    setVerifiedEmail(email)
    setVerificationSent(true)
  }

  const handleSocial = async (provider: 'google' | 'github') => {
    setError('')
    await authClient.signIn.social({ provider, callbackURL: '/templates' })
  }

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: authError } = await authClient.signIn.magicLink({
      email: magicEmail,
      callbackURL: '/templates',
    })
    setLoading(false)
    if (authError) {
      setError(friendlyAuthError(authError.message ?? ''))
      return
    }
    setMagicSent(true)
  }

  const fields: { label: string; key: FieldKey; value: string; setter: (v: string) => void; type: 'text' | 'email' | 'password' }[] = [
    { label: 'Name', key: 'name', value: name, setter: setName, type: 'text' },
    { label: 'Email', key: 'email', value: email, setter: setEmail, type: 'email' },
    { label: 'Password', key: 'password', value: password, setter: setPassword, type: 'password' },
  ]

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
          {verificationSent ? (
            <div className="border border-[#EBEBEB] rounded-xl p-8 text-center">
              <div className="w-12 h-12 bg-[#F0FDF4] rounded-full flex items-center justify-center mx-auto mb-5">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
              </div>
              <h1 className="text-[22px] font-extrabold text-[#0A0A0A] tracking-[-0.03em] mb-2">{COPY.verifyHeading}</h1>
              <p className="text-sm text-[#555] mb-1">{COPY.verifySubtext}</p>
              <p className="text-sm font-semibold text-[#111] mb-4">{verifiedEmail}</p>
              <p className="text-xs text-[#888]">{COPY.verifyNote}</p>
              <p className="text-[#999] text-[13px] mt-6">
                {COPY.verifyWrongEmail}{' '}
                <button
                  onClick={() => setVerificationSent(false)}
                  className="text-brand font-semibold bg-transparent border-none cursor-pointer hover:underline"
                >
                  {COPY.verifyWrongEmailLink}
                </button>
              </p>
            </div>
          ) : (
          <>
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
                </div>
              ) : (
                <form onSubmit={handleMagicLink} className="flex flex-col gap-3 mb-6">
                  <Input
                    type="email"
                    placeholder={COPY.magicEmailPlaceholder}
                    value={magicEmail}
                    onChange={e => setMagicEmail(e.target.value)}
                    required
                    className="focus-visible:ring-brand"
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

            {/* Email/password form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {fields.map(({ label, key, value, setter, type }) => (
                <div key={key}>
                  <label className="block text-[11px] font-bold tracking-[0.1em] uppercase text-[#555] mb-2">
                    {label}
                  </label>
                  <Input
                    type={type}
                    value={value}
                    onChange={e => {
                      setter(e.target.value)
                      if (fieldErrors[key]) setFieldErrors(prev => ({ ...prev, [key]: validateField(key, e.target.value) }))
                    }}
                    onBlur={e => handleBlur(key, e.target.value)}
                    className={`focus-visible:ring-brand${fieldErrors[key] ? ' border-[#DC2626] focus-visible:ring-[#DC2626]' : ''}`}
                  />
                  {fieldErrors[key] && (
                    <p className="mt-1.5 text-[12px] text-[#DC2626]">{fieldErrors[key]}</p>
                  )}
                </div>
              ))}

              {error && (
                <div className="text-[#DC2626] text-[13px] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2.5">
                  {error}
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
          </>
          )}
        </div>
      </div>
    </main>
  )
}
