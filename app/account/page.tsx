'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { authClient, useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'

const inputStyle: React.CSSProperties = {
  width: '100%', background: '#fff',
  border: '1px solid #EBEBEB', borderRadius: '8px',
  color: '#111', padding: '12px 14px', fontSize: 14,
  outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.15s',
  fontFamily: 'var(--font-jakarta), sans-serif',
}

const labelStyle: React.CSSProperties = {
  display: 'block', color: '#555', fontSize: 12,
  fontWeight: 600, letterSpacing: '0.04em',
  textTransform: 'uppercase', marginBottom: 8,
}

const primaryBtn = (disabled: boolean): React.CSSProperties => ({
  background: disabled ? '#F7A0A0' : '#FF2020',
  color: '#fff', border: 'none', borderRadius: '8px',
  padding: '11px 20px', fontSize: 14, fontWeight: 700,
  cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'background 0.15s',
  boxShadow: disabled ? 'none' : '0 4px 16px rgba(255,32,32,0.24)',
})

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
    <div style={{
      border: `1px solid ${danger ? '#FECACA' : '#EBEBEB'}`,
      borderRadius: 12, overflow: 'hidden', marginBottom: 20,
    }}>
      <div style={{
        padding: '20px 24px',
        borderBottom: `1px solid ${danger ? '#FECACA' : '#EBEBEB'}`,
        background: danger ? '#FFF5F5' : '#FAFAFA',
      }}>
        <h2 style={{ margin: 0, color: danger ? '#DC2626' : '#111', fontSize: 15, fontWeight: 700, letterSpacing: '-0.02em' }}>
          {title}
        </h2>
        {description && (
          <p style={{ margin: '4px 0 0', color: '#666', fontSize: 13, lineHeight: 1.5 }}>{description}</p>
        )}
      </div>
      <div style={{ padding: '24px' }}>{children}</div>
    </div>
  )
}

function FeedbackBox({ text, type }: Msg) {
  const isErr = type === 'error'
  return (
    <div style={{
      color: isErr ? '#DC2626' : '#15803D',
      background: isErr ? '#FEF2F2' : '#F0FDF4',
      border: `1px solid ${isErr ? '#FECACA' : '#BBF7D0'}`,
      borderRadius: 6, padding: '10px 12px', fontSize: 13,
    }}>
      {text}
    </div>
  )
}

function Logo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" style={{ flexShrink: 0 }}>
      <rect width="32" height="32" rx="7" fill="#FF2020"/>
      <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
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

  // Profile
  const [name, setName] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileMsg, setProfileMsg] = useState<Msg | null>(null)

  // Email
  const [newEmail, setNewEmail] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)
  const [emailMsg, setEmailMsg] = useState<Msg | null>(null)

  // Password
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwLoading, setPwLoading] = useState(false)
  const [pwMsg, setPwMsg] = useState<Msg | null>(null)

  // 2FA disable
  const [showDisable2FA, setShowDisable2FA] = useState(false)
  const [disablePw, setDisablePw] = useState('')
  const [disableLoading, setDisableLoading] = useState(false)
  const [disableMsg, setDisableMsg] = useState<Msg | null>(null)

  // Sessions
  const [revokingToken, setRevokingToken] = useState<string | null>(null)

  // Delete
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

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setEmailMsg(null)
    setEmailLoading(true)
    const { error } = await authClient.changeEmail({
      newEmail: newEmail.trim(),
      callbackURL: '/account',
    })
    if (error) {
      setEmailMsg({ text: error.message ?? 'Failed to change email', type: 'error' })
    } else {
      setEmailMsg({ text: 'Verification email sent. Check your inbox to confirm.', type: 'success' })
      setNewEmail('')
    }
    setEmailLoading(false)
  }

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

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault()
    setDisableMsg(null)
    setDisableLoading(true)
    const { error } = await authClient.twoFactor.disable({ password: disablePw })
    if (error) {
      setDisableMsg({ text: error.message ?? 'Failed to disable 2FA', type: 'error' })
    } else {
      setDisableMsg({ text: '2FA disabled.', type: 'success' })
      setDisablePw(''); setShowDisable2FA(false)
    }
    setDisableLoading(false)
  }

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
      <main style={{ background: '#fff', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-jakarta), sans-serif' }}>
        <p style={{ color: '#999', fontSize: 14 }}>Loading…</p>
      </main>
    )
  }

  if (!session) return null

  const user = session.user as typeof session.user & { twoFactorEnabled?: boolean }
  const currentToken = (session as typeof session & { session: { token: string } }).session?.token

  return (
    <main style={{ background: '#fff', minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-jakarta), sans-serif' }}>
      {/* Nav */}
      <nav className="dtv-page-nav" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '56px', borderBottom: '1px solid #EBEBEB' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, fontWeight: 800, fontSize: 16, color: '#111', letterSpacing: '-0.03em', textDecoration: 'none' }}>
          <Logo />
          Data<span style={{ color: '#FF2020' }}>To</span>Video
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/dashboard" style={{ color: '#555', fontSize: 14, textDecoration: 'none' }}>
            ← Dashboard
          </Link>
          <UserMenu
            name={user.name ?? null}
            email={user.email}
            image={user.image ?? null}
          />
        </div>
      </nav>

      <div className="dtv-page-body" style={{ flex: 1, maxWidth: 640, width: '100%' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 40 }}>
          {user.image && (
            <img
              src={user.image}
              alt={user.name ?? 'Avatar'}
              style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid #EBEBEB', objectFit: 'cover', flexShrink: 0 }}
            />
          )}
          <div>
            <h1 style={{ color: '#111', fontSize: 24, fontWeight: 800, margin: '0 0 2px', letterSpacing: '-0.03em' }}>
              {user.name ?? 'Account settings'}
            </h1>
            <p style={{ color: '#666', fontSize: 13, margin: 0 }}>{user.email}</p>
          </div>
        </div>

        {/* ── Profile ── */}
        <SectionCard title="Profile" description="Your display name shown across the app.">
          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={labelStyle}>Name</label>
              <input
                type="text" value={name} required
                onChange={e => setName(e.target.value)}
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = '#FF2020')}
                onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
              />
            </div>
            {profileMsg && <FeedbackBox {...profileMsg} />}
            <div>
              <button
                type="submit"
                disabled={profileLoading || !name.trim() || name.trim() === (user.name ?? '')}
                style={primaryBtn(profileLoading || !name.trim() || name.trim() === (user.name ?? ''))}
              >
                {profileLoading ? 'Saving…' : 'Save name'}
              </button>
            </div>
          </form>
        </SectionCard>

        {/* ── Email ── */}
        <SectionCard title="Email address" description="A verification link is sent to your current email to confirm changes.">
          <div style={{ marginBottom: 20, padding: '12px 16px', background: '#F9F9F9', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 14, color: '#555' }}>Current:</span>
            <strong style={{ fontSize: 14, color: '#111' }}>{user.email}</strong>
            {user.emailVerified && (
              <span style={{ background: '#F0FDF4', color: '#15803D', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>Verified</span>
            )}
          </div>
          <form onSubmit={handleChangeEmail} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={labelStyle}>New email address</label>
              <input
                type="email" value={newEmail} required
                onChange={e => setNewEmail(e.target.value)}
                placeholder="new@example.com"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = '#FF2020')}
                onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
              />
            </div>
            {emailMsg && <FeedbackBox {...emailMsg} />}
            <div>
              <button type="submit" disabled={emailLoading || !newEmail.trim()} style={primaryBtn(emailLoading || !newEmail.trim())}>
                {emailLoading ? 'Sending…' : 'Change email'}
              </button>
            </div>
          </form>
        </SectionCard>

        {/* ── Password (only for credential accounts) ── */}
        {hasPassword && (
          <SectionCard title="Password" description="Minimum 8 characters. Changes revoke all other active sessions.">
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={labelStyle}>Current password</label>
                <input
                  type="password" value={currentPw} required
                  onChange={e => setCurrentPw(e.target.value)}
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>
              <div>
                <label style={labelStyle}>New password</label>
                <input
                  type="password" value={newPw} required minLength={8}
                  onChange={e => setNewPw(e.target.value)}
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>
              <div>
                <label style={labelStyle}>Confirm new password</label>
                <input
                  type="password" value={confirmPw} required
                  onChange={e => setConfirmPw(e.target.value)}
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#FF2020')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>
              {pwMsg && <FeedbackBox {...pwMsg} />}
              <div>
                <button
                  type="submit"
                  disabled={pwLoading || !currentPw || !newPw || !confirmPw}
                  style={primaryBtn(pwLoading || !currentPw || !newPw || !confirmPw)}
                >
                  {pwLoading ? 'Changing…' : 'Change password'}
                </button>
              </div>
            </form>
          </SectionCard>
        )}

        {/* ── Connected accounts ── */}
        {socialProviders.length > 0 && (
          <SectionCard title="Connected accounts" description="Social providers linked to your account.">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {socialProviders.map(acc => (
                <div
                  key={acc.id}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', border: '1px solid #EBEBEB', borderRadius: 8 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {acc.providerId === 'google' && <GoogleIcon />}
                    {acc.providerId === 'github' && <GitHubIcon />}
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#111', textTransform: 'capitalize' }}>
                      {acc.providerId}
                    </span>
                  </div>
                  <span style={{ background: '#F0FDF4', color: '#15803D', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20 }}>
                    Connected
                  </span>
                </div>
              ))}
            </div>
          </SectionCard>
        )}

        {/* ── Security ── */}
        <SectionCard title="Security" description="Two-factor authentication and passkeys.">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* 2FA row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', border: '1px solid #EBEBEB', borderRadius: 10 }}>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#111' }}>Two-factor authentication</p>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: '#666' }}>
                  {user.twoFactorEnabled
                    ? 'On — TOTP code required at sign in'
                    : 'Off — add an authenticator app for extra security'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, marginLeft: 16 }}>
                {user.twoFactorEnabled ? (
                  <>
                    <span style={{ background: '#F0FDF4', color: '#15803D', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20 }}>ON</span>
                    <button
                      onClick={() => { setShowDisable2FA(s => !s); setDisableMsg(null) }}
                      style={{ background: 'none', border: '1px solid #EBEBEB', borderRadius: 6, padding: '6px 14px', fontSize: 12, fontWeight: 600, color: '#555', cursor: 'pointer', transition: 'border-color 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = '#999')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = '#EBEBEB')}
                    >
                      Disable
                    </button>
                  </>
                ) : (
                  <Link
                    href="/account/two-factor/setup"
                    style={{ background: '#111', color: '#fff', borderRadius: 6, padding: '7px 16px', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}
                  >
                    Enable
                  </Link>
                )}
              </div>
            </div>

            {/* Disable 2FA inline */}
            {showDisable2FA && (
              <form onSubmit={handleDisable2FA} style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px', background: '#FFF8F8', border: '1px solid #FECACA', borderRadius: 10 }}>
                <div>
                  <label style={labelStyle}>Confirm your password to disable 2FA</label>
                  <input
                    type="password" required value={disablePw}
                    onChange={e => setDisablePw(e.target.value)}
                    placeholder="Current password"
                    style={inputStyle}
                    onFocus={e => (e.target.style.borderColor = '#FF2020')}
                    onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                  />
                </div>
                {disableMsg && <FeedbackBox {...disableMsg} />}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" disabled={disableLoading || !disablePw} style={{ ...primaryBtn(disableLoading || !disablePw), padding: '10px 16px' }}>
                    {disableLoading ? 'Disabling…' : 'Confirm disable'}
                  </button>
                  <button type="button" onClick={() => { setShowDisable2FA(false); setDisablePw(''); setDisableMsg(null) }}
                    style={{ background: 'none', border: '1px solid #EBEBEB', borderRadius: 8, padding: '10px 16px', fontSize: 14, fontWeight: 600, color: '#555', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Passkeys row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', border: '1px solid #EBEBEB', borderRadius: 10 }}>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#111' }}>Passkeys</p>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: '#666' }}>Sign in with Face ID, Touch ID, or a security key — no password needed</p>
              </div>
              <Link
                href="/account/passkeys"
                style={{ background: '#111', color: '#fff', borderRadius: 6, padding: '7px 16px', fontSize: 12, fontWeight: 700, textDecoration: 'none', flexShrink: 0, marginLeft: 16 }}
              >
                Manage
              </Link>
            </div>
          </div>
        </SectionCard>

        {/* ── Active sessions ── */}
        <SectionCard title="Active sessions" description="Devices currently signed in to your account.">
          {sessionsLoading ? (
            <p style={{ color: '#999', fontSize: 14, margin: 0 }}>Loading…</p>
          ) : sessions.length === 0 ? (
            <p style={{ color: '#999', fontSize: 14, margin: 0 }}>No sessions found.</p>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: sessions.length > 1 ? 16 : 0 }}>
                {sessions.map(s => {
                  const isCurrent = s.token === currentToken
                  const ua = s.userAgent ?? 'Unknown device'
                  const uaShort = ua.length > 70 ? ua.slice(0, 70) + '…' : ua
                  return (
                    <div
                      key={s.id}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                        padding: '12px 16px',
                        border: `1px solid ${isCurrent ? '#FF2020' : '#EBEBEB'}`,
                        borderRadius: 10,
                        background: isCurrent ? '#FFF8F8' : '#fff',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {uaShort}
                          {isCurrent && (
                            <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: '#FF2020', background: '#FEE2E2', padding: '2px 8px', borderRadius: 20 }}>
                              This device
                            </span>
                          )}
                        </p>
                        <p style={{ margin: '3px 0 0', fontSize: 12, color: '#999' }}>
                          {s.ipAddress ? `${s.ipAddress} · ` : ''}
                          Started {new Date(s.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {!isCurrent && (
                        <button
                          onClick={() => handleRevokeSession(s.token)}
                          disabled={revokingToken === s.token}
                          style={{ flexShrink: 0, background: 'none', border: '1px solid #EBEBEB', borderRadius: 6, padding: '6px 14px', fontSize: 12, fontWeight: 600, color: '#DC2626', cursor: revokingToken === s.token ? 'not-allowed' : 'pointer', transition: 'border-color 0.15s' }}
                          onMouseEnter={e => (e.currentTarget.style.borderColor = '#DC2626')}
                          onMouseLeave={e => (e.currentTarget.style.borderColor = '#EBEBEB')}
                        >
                          {revokingToken === s.token ? 'Revoking…' : 'Revoke'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
              {sessions.length > 1 && (
                <button
                  onClick={handleRevokeOthers}
                  style={{ width: '100%', background: 'none', border: '1px solid #EBEBEB', borderRadius: 8, padding: '11px 16px', fontSize: 13, fontWeight: 600, color: '#555', cursor: 'pointer', transition: 'border-color 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = '#999')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = '#EBEBEB')}
                >
                  Sign out of all other sessions
                </button>
              )}
            </>
          )}
        </SectionCard>

        {/* ── Delete confirmation modal ── */}
        {showDeleteModal && (
          <div style={{
            position: 'fixed', inset: 0, zIndex: 50,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '16px',
          }}>
            <div style={{
              background: '#fff', borderRadius: 16, maxWidth: 480, width: '100%',
              padding: '32px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
              fontFamily: 'var(--font-jakarta), sans-serif',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 2a8 8 0 100 16A8 8 0 0010 2zm0 4a1 1 0 011 1v4a1 1 0 01-2 0V7a1 1 0 011-1zm0 8a1 1 0 100-2 1 1 0 000 2z" fill="#DC2626"/>
                  </svg>
                </div>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#111', letterSpacing: '-0.03em' }}>
                  This cannot be undone
                </h2>
              </div>

              <p style={{ margin: '0 0 16px', fontSize: 14, color: '#444', lineHeight: 1.6 }}>
                Deleting your account will permanently:
              </p>
              <ul style={{ margin: '0 0 24px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  'Remove your account and all login methods',
                  'Delete every project you have created',
                  'Delete all uploaded spreadsheets and rendered videos',
                  'Cancel any active or pending renders',
                  'Sign you out of all devices immediately',
                ].map(item => (
                  <li key={item} style={{ fontSize: 14, color: '#DC2626', lineHeight: 1.5 }}>{item}</li>
                ))}
              </ul>
              <p style={{ margin: '0 0 24px', fontSize: 13, color: '#888', lineHeight: 1.5, padding: '12px 14px', background: '#FFF5F5', borderRadius: 8, border: '1px solid #FECACA' }}>
                There is no recovery. The DataToVideo team cannot restore deleted accounts or their data.
              </p>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleteLoading}
                  style={{ flex: 1, background: '#F4F4F4', color: '#111', border: 'none', borderRadius: 8, padding: '12px', fontSize: 14, fontWeight: 600, cursor: deleteLoading ? 'not-allowed' : 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteAccount}
                  disabled={deleteLoading}
                  style={{ flex: 1, background: deleteLoading ? '#F87171' : '#DC2626', color: '#fff', border: 'none', borderRadius: 8, padding: '12px', fontSize: 14, fontWeight: 700, cursor: deleteLoading ? 'not-allowed' : 'pointer', transition: 'background 0.15s' }}
                >
                  {deleteLoading ? 'Deleting…' : 'Yes, delete my account'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Danger zone ── */}
        <SectionCard title="Danger zone" description="Permanently delete your account and all projects. Cannot be undone." danger>
          <form onSubmit={handleDeleteAccount} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {hasPassword && (
              <div>
                <label style={labelStyle}>Your password</label>
                <input
                  type="password" value={deletePw}
                  onChange={e => setDeletePw(e.target.value)}
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#DC2626')}
                  onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
                />
              </div>
            )}
            <div>
              <label style={labelStyle}>Type "delete my account" to confirm</label>
              <input
                type="text" value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                placeholder="delete my account"
                style={inputStyle}
                onFocus={e => (e.target.style.borderColor = '#DC2626')}
                onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
              />
            </div>
            {deleteMsg && <FeedbackBox {...deleteMsg} />}
            <button
              type="submit"
              disabled={deleteLoading || deleteConfirm.toLowerCase() !== 'delete my account'}
              style={{
                background: (deleteLoading || deleteConfirm.toLowerCase() !== 'delete my account') ? '#FEE2E2' : '#DC2626',
                color: (deleteLoading || deleteConfirm.toLowerCase() !== 'delete my account') ? '#F87171' : '#fff',
                border: 'none', borderRadius: 8, padding: '12px 20px',
                fontSize: 14, fontWeight: 700,
                cursor: (deleteLoading || deleteConfirm !== 'delete my account') ? 'not-allowed' : 'pointer',
                transition: 'background 0.15s',
              }}
            >
              {deleteLoading ? 'Deleting…' : 'Delete my account'}
            </button>
          </form>
        </SectionCard>
      </div>
    </main>
  )
}
