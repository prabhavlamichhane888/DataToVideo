// MVP: passkeys disabled — redirect to account settings
import { redirect } from 'next/navigation'

export default function PasskeysPage() {
  redirect('/account')
}

/* ── ORIGINAL CODE (re-enable when passkeys are ready) ──────────────────────
'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { startRegistration } from '@simplewebauthn/browser'
import { useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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
      const optionsRes = await fetch('/api/passkeys/register-options')
      if (!optionsRes.ok) {
        const { error: err } = await optionsRes.json()
        throw new Error(err ?? 'Failed to get registration options')
      }
      const options = await optionsRes.json()

      const registrationResponse = await startRegistration(options)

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

      <div className="flex-1 w-full max-w-[560px] mx-auto px-6 py-12">
        <h1 className="text-[28px] font-extrabold tracking-tight text-neutral-900 mb-2">
          Passkeys
        </h1>
        <p className="text-sm text-neutral-500 mb-10 leading-relaxed">
          Sign in using Face ID, Touch ID, or a hardware security key — no password needed.
        </p>

        <div className="border border-neutral-200 rounded-xl p-7 mb-6">
          <h2 className="text-base font-bold tracking-tight text-neutral-900 mb-4">
            Register new passkey
          </h2>
          <form onSubmit={handleAdd} className="flex gap-2.5">
            <Input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Passkey name (e.g. MacBook Touch ID)"
              className="flex-1 h-11"
            />
            <Button
              type="submit"
              disabled={adding}
              className="bg-brand hover:bg-[#D91A1A] text-white font-bold whitespace-nowrap shadow-[0_4px_16px_rgba(255,32,32,0.24)] disabled:bg-brand/40 disabled:shadow-none h-11 px-5"
            >
              {adding ? 'Registering…' : 'Add passkey'}
            </Button>
          </form>
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md px-3 py-2.5 text-red-600 text-sm mt-3">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-md px-3 py-2.5 text-green-700 text-sm mt-3">
              {success}
            </div>
          )}
        </div>

        <div className="border border-neutral-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200">
            <h2 className="text-base font-bold tracking-tight text-neutral-900">
              Registered passkeys
            </h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-neutral-400 text-sm">Loading…</div>
          ) : passkeys.length === 0 ? (
            <div className="p-8 text-center text-neutral-400 text-sm">No passkeys registered yet.</div>
          ) : (
            passkeys.map((pk, i) => (
              <div
                key={pk.id}
                className={`flex items-center justify-between px-5 py-4 ${i < passkeys.length - 1 ? 'border-b border-neutral-200' : ''}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center text-base">
                    🔑
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {pk.name ?? 'Unnamed passkey'}
                    </p>
                    {pk.createdAt && (
                      <p className="text-xs text-neutral-400 mt-0.5">
                        Added {new Date(pk.createdAt).toLocaleDateString()}
                        {pk.deviceType && ` · ${pk.deviceType}`}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(pk.id)}
                  disabled={deletingId === pk.id}
                  className="text-red-600 border-neutral-200 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                >
                  {deletingId === pk.id ? 'Removing…' : 'Remove'}
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  )
}
──────────────────────────────────────────────────────────────────────────── */
