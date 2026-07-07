'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient, useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'

type BaSession = {
  id: string
  token: string
  createdAt: Date | string
  expiresAt: Date | string
  ipAddress?: string | null
  userAgent?: string | null
}

type BaAccount = {
  id: string
  providerId: string
  accountId: string
}

type Msg = { text: string; type: 'error' | 'success' }

function SectionCard({ title, description, danger, children }: {
  title: string; description?: string; danger?: boolean; children: React.ReactNode
}) {
  return (
    <div className={`border rounded-xl overflow-hidden mb-5 ${danger ? 'border-red-200' : 'border-neutral-200'}`}>
      <div className={`px-6 py-5 border-b ${danger ? 'border-red-200 bg-red-50' : 'border-neutral-200 bg-neutral-50'}`}>
        <h2 className={`text-[15px] font-bold tracking-tight ${danger ? 'text-red-600' : 'text-neutral-900'}`}>
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-neutral-500 text-[13px] leading-snug">{description}</p>
        )}
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

function FeedbackBox({ text, type }: Msg) {
  const isErr = type === 'error'
  return (
    <div className={`rounded-md px-3 py-2.5 text-sm border ${
      isErr ? 'bg-red-50 border-red-200 text-red-600' : 'bg-green-50 border-green-200 text-green-700'
    }`}>
      {text}
    </div>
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

function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="#111">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
    </svg>
  )
}

export default function AccountPage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()

  const [accounts, setAccounts] = useState<BaAccount[]>([])
  const [sessions, setSessions] = useState<BaSession[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)

  const [name, setName] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileMsg, setProfileMsg] = useState<Msg | null>(null)

  // MVP: email change disabled
  // const [newEmail, setNewEmail] = useState('')
  // const [emailLoading, setEmailLoading] = useState(false)
  // const [emailMsg, setEmailMsg] = useState<Msg | null>(null)

  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwLoading, setPwLoading] = useState(false)
  const [pwMsg, setPwMsg] = useState<Msg | null>(null)

  // MVP: 2FA disabled
  // const [showDisable2FA, setShowDisable2FA] = useState(false)
  // const [disablePw, setDisablePw] = useState('')
  // const [disableLoading, setDisableLoading] = useState(false)
  // const [disableMsg, setDisableMsg] = useState<Msg | null>(null)

  const [revokingToken, setRevokingToken] = useState<string | null>(null)

  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deletePw, setDeletePw] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteMsg, setDeleteMsg] = useState<Msg | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  useEffect(() => {
    if (session?.user?.name) setName(session.user.name)
  }, [session])

  const loadAccounts = useCallback(async () => {
    const { data } = await authClient.listAccounts()
    if (data) setAccounts(data as BaAccount[])
  }, [])

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true)
    const { data } = await authClient.listSessions()
    if (data) setSessions(data as BaSession[])
    setSessionsLoading(false)
  }, [])

  useEffect(() => {
    if (session) {
      loadAccounts()
      loadSessions()
    }
  }, [session, loadAccounts, loadSessions])

  const hasPassword = accounts.some(a => a.providerId === 'credential')
  const socialProviders = accounts.filter(a => a.providerId !== 'credential')

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg(null)
    setProfileLoading(true)
    const { error } = await authClient.updateUser({ name: name.trim() })
    setProfileMsg(error
      ? { text: error.message ?? 'Update failed', type: 'error' }
      : { text: 'Name updated.', type: 'success' })
    setProfileLoading(false)
  }

  // MVP: email change disabled
  // const handleChangeEmail = async (e: React.FormEvent) => {
  //   e.preventDefault()
  //   setEmailMsg(null)
  //   setEmailLoading(true)
  //   const { error } = await authClient.changeEmail({
  //     newEmail: newEmail.trim(),
  //     callbackURL: '/account',
  //   })
  //   if (error) {
  //     setEmailMsg({ text: error.message ?? 'Failed to change email', type: 'error' })
  //   } else {
  //     setEmailMsg({ text: 'Verification email sent. Check your inbox to confirm.', type: 'success' })
  //     setNewEmail('')
  //   }
  //   setEmailLoading(false)
  // }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwMsg(null)
    if (newPw !== confirmPw) { setPwMsg({ text: 'Passwords do not match', type: 'error' }); return }
    if (newPw.length < 8) { setPwMsg({ text: 'Minimum 8 characters', type: 'error' }); return }
    setPwLoading(true)
    const { error } = await authClient.changePassword({
      currentPassword: currentPw,
      newPassword: newPw,
      revokeOtherSessions: true,
    })
    if (error) {
      setPwMsg({ text: error.message ?? 'Failed to change password', type: 'error' })
    } else {
      setPwMsg({ text: 'Password changed. Other sessions revoked.', type: 'success' })
      setCurrentPw(''); setNewPw(''); setConfirmPw('')
      await loadSessions()
    }
    setPwLoading(false)
  }

  const handleRevokeSession = async (token: string) => {
    setRevokingToken(token)
    await authClient.revokeSession({ token })
    await loadSessions()
    setRevokingToken(null)
  }

  const handleRevokeOthers = async () => {
    await authClient.revokeOtherSessions()
    await loadSessions()
  }

  // MVP: 2FA disabled
  // const handleDisable2FA = async (e: React.FormEvent) => {
  //   e.preventDefault()
  //   setDisableMsg(null)
  //   setDisableLoading(true)
  //   const { error } = await authClient.twoFactor.disable({ password: disablePw })
  //   if (error) {
  //     setDisableMsg({ text: error.message ?? 'Failed to disable 2FA', type: 'error' })
  //   } else {
  //     setDisableMsg({ text: '2FA disabled.', type: 'success' })
  //     setDisablePw(''); setShowDisable2FA(false)
  //   }
  //   setDisableLoading(false)
  // }

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (deleteConfirm.toLowerCase() !== 'delete my account') {
      setDeleteMsg({ text: 'Type "delete my account" to confirm', type: 'error' })
      return
    }
    setDeleteMsg(null)
    setShowDeleteModal(true)
  }

  const confirmDeleteAccount = async () => {
    setDeleteLoading(true)
    const payload: { callbackURL: string; password?: string } = { callbackURL: '/' }
    if (hasPassword && deletePw) payload.password = deletePw
    const { error } = await authClient.deleteUser(payload)
    if (error) {
      setDeleteMsg({ text: error.message ?? 'Failed to delete account', type: 'error' })
      setDeleteLoading(false)
      setShowDeleteModal(false)
    } else {
      router.push('/')
    }
  }

  useEffect(() => {
    if (!isPending && !session) router.push('/sign-in')
  }, [isPending, session, router])

  if (isPending) {
    return (
      <main className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-neutral-400 text-sm">Loading…</p>
      </main>
    )
  }

  if (!session) return null

  const user = session.user
  const currentToken = (session as typeof session & { session: { token: string } }).session?.token

  return (
    <main className="min-h-screen flex flex-col bg-white">
      {/* Nav */}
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
          <Link href="/dashboard" className="text-neutral-500 text-sm no-underline">
            ← Dashboard
          </Link>
          <UserMenu
            name={user.name ?? null}
            email={user.email}
            image={user.image ?? null}
          />
        </div>
      </nav>

      <div className="flex-1 w-full max-w-[640px] mx-auto px-8 py-10 max-md:px-5 max-sm:px-4">
        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          {user.image && (
            <img
              src={user.image}
              alt={user.name ?? 'Avatar'}
              className="w-14 h-14 rounded-full border-2 border-neutral-200 object-cover shrink-0"
            />
          )}
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 mb-0.5">
              {user.name ?? 'Account settings'}
            </h1>
            <p className="text-[13px] text-neutral-500">{user.email}</p>
          </div>
        </div>

        {/* ── Profile ── */}
        <SectionCard title="Profile" description="Your display name shown across the app.">
          <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">Name</label>
              <Input
                type="text" value={name} required
                onChange={e => setName(e.target.value)}
                className="h-11"
              />
            </div>
            {profileMsg && <FeedbackBox {...profileMsg} />}
            <div>
              <Button
                type="submit"
                disabled={profileLoading || !name.trim() || name.trim() === (user.name ?? '')}
                className="bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none h-10 px-5"
              >
                {profileLoading ? 'Saving…' : 'Save name'}
              </Button>
            </div>
          </form>
        </SectionCard>

        {/* MVP: email change disabled */}
        {/* <SectionCard title="Email address" description="A verification link is sent to your current email to confirm changes.">
          <div className="mb-5 px-4 py-3 bg-neutral-50 rounded-lg flex items-center gap-2.5">
            <span className="text-sm text-neutral-500">Current:</span>
            <strong className="text-sm text-neutral-900">{user.email}</strong>
            {user.emailVerified && (
              <span className="bg-green-50 text-green-700 text-[11px] font-bold px-2 py-0.5 rounded-full">Verified</span>
            )}
          </div>
          <form onSubmit={handleChangeEmail} className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">New email address</label>
              <Input type="email" value={newEmail} required onChange={e => setNewEmail(e.target.value)} placeholder="new@example.com" className="h-11" />
            </div>
            {emailMsg && <FeedbackBox {...emailMsg} />}
            <div>
              <Button type="submit" disabled={emailLoading || !newEmail.trim()} className="bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none h-10 px-5">
                {emailLoading ? 'Sending…' : 'Change email'}
              </Button>
            </div>
          </form>
        </SectionCard> */}

        {/* ── Password ── */}
        {hasPassword && (
          <SectionCard title="Password" description="Minimum 8 characters. Changes revoke all other active sessions.">
            <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">Current password</label>
                <Input type="password" value={currentPw} required onChange={e => setCurrentPw(e.target.value)} className="h-11" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">New password</label>
                <Input type="password" value={newPw} required minLength={8} onChange={e => setNewPw(e.target.value)} className="h-11" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">Confirm new password</label>
                <Input type="password" value={confirmPw} required onChange={e => setConfirmPw(e.target.value)} className="h-11" />
              </div>
              {pwMsg && <FeedbackBox {...pwMsg} />}
              <div>
                <Button
                  type="submit"
                  disabled={pwLoading || !currentPw || !newPw || !confirmPw}
                  className="bg-brand hover:bg-[#D91A1A] text-white font-bold shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none h-10 px-5"
                >
                  {pwLoading ? 'Changing…' : 'Change password'}
                </Button>
              </div>
            </form>
          </SectionCard>
        )}

        {/* ── Connected accounts ── */}
        {socialProviders.length > 0 && (
          <SectionCard title="Connected accounts" description="Social providers linked to your account.">
            <div className="flex flex-col gap-2.5">
              {socialProviders.map(acc => (
                <div
                  key={acc.id}
                  className="flex items-center justify-between px-4 py-3 border border-neutral-200 rounded-lg"
                >
                  <div className="flex items-center gap-2.5">
                    {acc.providerId === 'google' && <GoogleIcon />}
                    {acc.providerId === 'github' && <GitHubIcon />}
                    <span className="text-sm font-semibold text-neutral-900 capitalize">{acc.providerId}</span>
                  </div>
                  <span className="bg-green-50 text-green-700 text-[11px] font-bold px-2.5 py-1 rounded-full">
                    Connected
                  </span>
                </div>
              ))}
            </div>
          </SectionCard>
        )}

        {/* MVP: 2FA + passkeys disabled — uncomment SectionCard below to re-enable */}
        {/* <SectionCard title="Security" description="Two-factor authentication and passkeys.">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between p-4 border border-neutral-200 rounded-xl">
              <div>
                <p className="text-sm font-semibold text-neutral-900">Two-factor authentication</p>
                <p className="text-[13px] text-neutral-500 mt-0.5">
                  {user.twoFactorEnabled
                    ? 'On — TOTP code required at sign in'
                    : 'Off — add an authenticator app for extra security'}
                </p>
              </div>
              <div className="flex gap-2 items-center shrink-0 ml-4">
                {user.twoFactorEnabled ? (
                  <>
                    <span className="bg-green-50 text-green-700 text-[11px] font-bold px-2.5 py-1 rounded-full">ON</span>
                    <Button variant="outline" size="sm" onClick={() => { setShowDisable2FA(s => !s); setDisableMsg(null) }}>
                      Disable
                    </Button>
                  </>
                ) : (
                  <Link href="/account/two-factor/setup" className="bg-neutral-900 text-white rounded-md px-4 py-1.5 text-xs font-bold no-underline">
                    Enable
                  </Link>
                )}
              </div>
            </div>
            {showDisable2FA && (
              <form onSubmit={handleDisable2FA} className="flex flex-col gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">
                    Confirm your password to disable 2FA
                  </label>
                  <Input type="password" required value={disablePw} onChange={e => setDisablePw(e.target.value)} placeholder="Current password" className="h-11" />
                </div>
                {disableMsg && <FeedbackBox {...disableMsg} />}
                <div className="flex gap-2">
                  <Button type="submit" disabled={disableLoading || !disablePw} className="bg-brand hover:bg-[#D91A1A] text-white font-bold disabled:bg-brand/40 h-10 px-4">
                    {disableLoading ? 'Disabling…' : 'Confirm disable'}
                  </Button>
                  <Button type="button" variant="outline" className="h-10 px-4" onClick={() => { setShowDisable2FA(false); setDisablePw(''); setDisableMsg(null) }}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}
            <div className="flex items-center justify-between p-4 border border-neutral-200 rounded-xl">
              <div>
                <p className="text-sm font-semibold text-neutral-900">Passkeys</p>
                <p className="text-[13px] text-neutral-500 mt-0.5">Sign in with Face ID, Touch ID, or a security key — no password needed</p>
              </div>
              <Link href="/account/passkeys" className="bg-neutral-900 text-white rounded-md px-4 py-1.5 text-xs font-bold no-underline shrink-0 ml-4">
                Manage
              </Link>
            </div>
          </div>
        </SectionCard> */}

        {/* ── Active sessions ── */}
        <SectionCard title="Active sessions" description="Devices currently signed in to your account.">
          {sessionsLoading ? (
            <p className="text-neutral-400 text-sm">Loading…</p>
          ) : sessions.length === 0 ? (
            <p className="text-neutral-400 text-sm">No sessions found.</p>
          ) : (
            <>
              <div className={`flex flex-col gap-2 ${sessions.length > 1 ? 'mb-4' : ''}`}>
                {sessions.map(s => {
                  const isCurrent = s.token === currentToken
                  const ua = s.userAgent ?? 'Unknown device'
                  const uaShort = ua.length > 70 ? ua.slice(0, 70) + '…' : ua
                  return (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 border rounded-xl ${
                        isCurrent ? 'border-brand bg-red-50' : 'border-neutral-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-neutral-900 truncate">
                          {uaShort}
                          {isCurrent && (
                            <span className="ml-2 text-[11px] font-bold text-brand bg-red-100 px-2 py-0.5 rounded-full">
                              This device
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          {s.ipAddress ? `${s.ipAddress} · ` : ''}
                          Started {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {!isCurrent && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRevokeSession(s.token)}
                          disabled={revokingToken === s.token}
                          className="shrink-0 text-red-600 border-neutral-200 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                        >
                          {revokingToken === s.token ? 'Revoking…' : 'Revoke'}
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
              {sessions.length > 1 && (
                <Button
                  variant="outline"
                  className="w-full h-10"
                  onClick={handleRevokeOthers}
                >
                  Sign out of all other sessions
                </Button>
              )}
            </>
          )}
        </SectionCard>

        {/* ── Danger zone ── */}
        <SectionCard title="Danger zone" description="Permanently delete your account and all projects. Cannot be undone." danger>
          <form onSubmit={handleDeleteAccount} className="flex flex-col gap-4">
            {hasPassword && (
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">Your password</label>
                <Input
                  type="password" value={deletePw}
                  onChange={e => setDeletePw(e.target.value)}
                  className="h-11"
                />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-500 tracking-widest uppercase">
                Type &quot;delete my account&quot; to confirm
              </label>
              <Input
                type="text" value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                placeholder="delete my account"
                className="h-11"
              />
            </div>
            {deleteMsg && <FeedbackBox {...deleteMsg} />}
            <Button
              type="submit"
              disabled={deleteLoading || deleteConfirm.toLowerCase() !== 'delete my account'}
              className="bg-red-600 hover:bg-red-700 text-white font-bold disabled:bg-red-200 disabled:text-red-400 h-11"
            >
              {deleteLoading ? 'Deleting…' : 'Delete my account'}
            </Button>
          </form>
        </SectionCard>
      </div>

      {/* ── Delete confirmation modal ── */}
      <AlertDialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M10 2a8 8 0 100 16A8 8 0 0010 2zm0 4a1 1 0 011 1v4a1 1 0 01-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" fill="#DC2626"/>
                </svg>
              </div>
              <AlertDialogTitle className="text-[18px] font-extrabold tracking-tight">
                This cannot be undone
              </AlertDialogTitle>
            </div>
          </AlertDialogHeader>

          <p className="text-sm text-neutral-600 leading-relaxed mb-3">
            Deleting your account will permanently:
          </p>
          <ul className="flex flex-col gap-2 mb-5 pl-5">
            {[
              'Remove your account and all login methods',
              'Delete every project you have created',
              'Delete all uploaded spreadsheets and rendered videos',
              'Cancel any active or pending renders',
              'Sign you out of all devices immediately',
            ].map(item => (
              <li key={item} className="text-sm text-red-600 leading-snug">{item}</li>
            ))}
          </ul>
          <p className="text-[13px] text-neutral-500 leading-relaxed px-3.5 py-3 bg-red-50 rounded-lg border border-red-200 mb-5">
            There is no recovery. The DataToVideo team cannot restore deleted accounts or their data.
          </p>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteAccount}
              disabled={deleteLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteLoading ? 'Deleting…' : 'Yes, delete my account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
