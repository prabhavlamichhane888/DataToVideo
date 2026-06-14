'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function DeleteProjectButton({ projectId, status }: { projectId: string; status: string }) {
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isActive = status === 'QUEUED' || status === 'RENDERING'

  const doDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setDeleting(true)
    setError(null)
    const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
    if (res.ok) {
      router.refresh()
    } else {
      const body = await res.json().catch(() => ({}))
      setError(body.error ?? 'Failed to delete')
      setDeleting(false)
      setConfirm(false)
    }
  }

  if (isActive) {
    return (
      <span
        title="Cancel render before deleting"
        style={{
          fontFamily: 'var(--font-jetbrains), monospace',
          fontSize: 11, color: 'var(--dtv-muted)',
          border: '1px solid var(--dtv-border)', padding: '6px 14px',
          letterSpacing: '0.06em', cursor: 'not-allowed',
        }}
      >
        Delete
      </span>
    )
  }

  if (confirm) {
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {error && <span style={{ color: '#f87171', fontSize: 10, fontFamily: 'var(--font-jetbrains), monospace' }}>{error}</span>}
        <button
          onClick={doDelete}
          disabled={deleting}
          style={{
            background: '#f87171', color: 'var(--dtv-bg)', border: 'none',
            padding: '6px 14px', fontWeight: 700,
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: 11, letterSpacing: '0.06em',
            cursor: deleting ? 'not-allowed' : 'pointer',
            opacity: deleting ? 0.6 : 1,
          }}
        >
          {deleting ? '…' : 'Confirm'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); setConfirm(false) }}
          style={{
            background: 'none', border: '1px solid var(--dtv-border)',
            color: 'var(--dtv-muted)', padding: '6px 10px',
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: 11, cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={(e) => { e.stopPropagation(); setConfirm(true) }}
      style={{
        background: 'none', border: '1px solid #f8717133',
        color: '#f87171', padding: '6px 14px',
        fontFamily: 'var(--font-jetbrains), monospace',
        fontSize: 11, letterSpacing: '0.06em', cursor: 'pointer',
      }}
    >
      Delete
    </button>
  )
}
