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
          fontSize: 12, color: '#BBB',
          border: '1px solid #EBEBEB', padding: '6px 14px',
          borderRadius: '6px', cursor: 'not-allowed',
        }}
      >
        Delete
      </span>
    )
  }

  if (confirm) {
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        {error && <span style={{ color: '#DC2626', fontSize: 11 }}>{error}</span>}
        <button
          onClick={doDelete}
          disabled={deleting}
          style={{
            background: '#DC2626', color: '#fff', border: 'none', borderRadius: '6px',
            padding: '6px 14px', fontWeight: 700,
            fontSize: 12,
            cursor: deleting ? 'not-allowed' : 'pointer',
            opacity: deleting ? 0.6 : 1,
          }}
        >
          {deleting ? '…' : 'Confirm'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); setConfirm(false) }}
          style={{
            background: 'none', border: '1px solid #EBEBEB', borderRadius: '6px',
            color: '#555', padding: '6px 10px',
            fontSize: 12, cursor: 'pointer',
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
        background: 'none', border: '1px solid #FECACA', borderRadius: '6px',
        color: '#DC2626', padding: '6px 14px',
        fontSize: 12, cursor: 'pointer',
      }}
    >
      Delete
    </button>
  )
}
