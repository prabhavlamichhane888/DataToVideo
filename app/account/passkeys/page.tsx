'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { startRegistration } from '@simplewebauthn/browser'
import { useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'

type Passkey = {
  id: string
  name?: string | null
  createdAt?: string | Date | null
  deviceType?: string
}

export default function PasskeysPage() {
  const { data: session } = useSession()
  const [passkeys, setPasskeys] = useState<Passkey[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadPasskeys = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/passkeys/list')
      if (res.ok) setPasskeys(await res.json())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadPasskeys() }, [loadPasskeys])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setAdding(true)

    try {
      // 1. Get registration options from server
      const optionsRes = await fetch('/api/passkeys/register-options')
      if (!optionsRes.ok) {
        const { error: err } = await optionsRes.json()
        throw new Error(err ?? 'Failed to get registration options')
      }
      const options = await optionsRes.json()

      // 2. Trigger browser WebAuthn dialog
      const registrationResponse = await startRegistration(options)

      // 3. Verify and store credential on server
      const verifyRes = await fetch('/api/passkeys/register-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...registrationResponse, name: newName.trim() || undefined }),
      })

      if (!verifyRes.ok) {
        const { error: err } = await verifyRes.json()
        throw new Error(err ?? 'Registration verification failed')
      }

      setSuccess('Passkey registered successfully.')
      setNewName('')
      await loadPasskeys()
    } catch (e) {
      if ((e as Error).name === 'NotAllowedError') {
        setError('Passkey registration was cancelled.')
      } else {
        setError((e as Error).message ?? 'Failed to register passkey')
      }
    } finally {
      setAdding(false)
    }
  }

  const handleDelete = async (id: string) => {
    setError('')
    setDeletingId(id)
    try {
      const res = await fetch('/api/passkeys/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) {
        const { error: err } = await res.json()
        throw new Error(err)
      }
      await loadPasskeys()
    } catch (e) {
      setError((e as Error).message ?? 'Failed to delete passkey')
    } finally {
      setDeletingId(null)
    }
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

      <div style={{ flex: 1, maxWidth: 560, margin: '0 auto', padding: '48px 24px', width: '100%' }}>
        <h1 style={{ color: '#111', fontSize: 28, fontWeight: 800, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
          Passkeys
        </h1>
        <p style={{ color: '#555', fontSize: 14, margin: '0 0 40px', lineHeight: 1.6 }}>
          Sign in using Face ID, Touch ID, or a hardware security key — no password needed.
        </p>

        {/* Add new passkey */}
        <div style={{ border: '1px solid #EBEBEB', borderRadius: 12, padding: 28, marginBottom: 24 }}>
          <h2 style={{ color: '#111', fontSize: 16, fontWeight: 700, margin: '0 0 16px', letterSpacing: '-0.02em' }}>
            Register new passkey
          </h2>
          <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Passkey name (e.g. MacBook Touch ID)"
              style={{
                flex: 1, border: '1px solid #EBEBEB', borderRadius: 8,
                padding: '11px 14px', fontSize: 14, color: '#111',
                outline: 'none', background: '#fff',
                transition: 'border-color 0.15s',
              }}
              onFocus={e => (e.target.style.borderColor = '#FF2020')}
              onBlur={e => (e.target.style.borderColor = '#EBEBEB')}
            />
            <button
              type="submit"
              disabled={adding}
              style={{
                background: adding ? '#F7A0A0' : '#FF2020',
                color: '#fff', border: 'none', borderRadius: 8,
                padding: '11px 20px', fontSize: 14, fontWeight: 700,
                cursor: adding ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: adding ? 'none' : '0 4px 16px rgba(255,32,32,0.24)',
              }}
            >
              {adding ? 'Registering…' : 'Add passkey'}
            </button>
          </form>
          {error && (
            <div style={{
              color: '#DC2626', fontSize: 13, background: '#FEF2F2',
              border: '1px solid #FECACA', borderRadius: 6,
              padding: '10px 12px', marginTop: 12,
            }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{
              color: '#15803D', fontSize: 13, background: '#F0FDF4',
              border: '1px solid #BBF7D0', borderRadius: 6,
              padding: '10px 12px', marginTop: 12,
            }}>
              {success}
            </div>
          )}
        </div>

        {/* Passkey list */}
        <div style={{ border: '1px solid #EBEBEB', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #EBEBEB' }}>
            <h2 style={{ color: '#111', fontSize: 16, fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>
              Registered passkeys
            </h2>
          </div>

          {loading ? (
            <div style={{ padding: '32px', textAlign: 'center', color: '#999', fontSize: 14 }}>
              Loading…
            </div>
          ) : passkeys.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', color: '#999', fontSize: 14 }}>
              No passkeys registered yet.
            </div>
          ) : (
            passkeys.map((pk, i) => (
              <div
                key={pk.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '16px 20px',
                  borderBottom: i < passkeys.length - 1 ? '1px solid #EBEBEB' : 'none',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: '#F5F5F5', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 16,
                  }}>
                    🔑
                  </div>
                  <div>
                    <p style={{ margin: 0, color: '#111', fontSize: 14, fontWeight: 600 }}>
                      {pk.name ?? 'Unnamed passkey'}
                    </p>
                    {pk.createdAt && (
                      <p style={{ margin: 0, color: '#999', fontSize: 12, marginTop: 2 }}>
                        Added {new Date(pk.createdAt).toLocaleDateString()}
                        {pk.deviceType && ` · ${pk.deviceType}`}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(pk.id)}
                  disabled={deletingId === pk.id}
                  style={{
                    background: 'none', border: '1px solid #EBEBEB', borderRadius: 6,
                    padding: '6px 14px', fontSize: 13, color: '#DC2626',
                    cursor: deletingId === pk.id ? 'not-allowed' : 'pointer',
                    fontWeight: 600, transition: 'border-color 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = '#DC2626')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = '#EBEBEB')}
                >
                  {deletingId === pk.id ? 'Removing…' : 'Remove'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  )
}
