'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function DeleteProjectButton({ projectId, status }: { projectId: string; status: string }) {
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isActive = ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING'].includes(status)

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
        className="text-xs text-neutral-300 border border-neutral-200 px-3.5 py-1.5 rounded-md cursor-not-allowed"
      >
        Delete
      </span>
    )
  }

  if (confirm) {
    return (
      <div className="flex items-center gap-1.5">
        {error && <span className="text-[11px] text-red-600">{error}</span>}
        <button
          onClick={doDelete}
          disabled={deleting}
          className="text-xs font-bold bg-red-600 text-white rounded-md px-3.5 py-1.5 cursor-pointer hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed border-0"
        >
          {deleting ? '…' : 'Confirm'}
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); setConfirm(false) }}
          className="text-xs text-neutral-600 border border-neutral-200 bg-transparent rounded-md px-2.5 py-1.5 cursor-pointer hover:bg-neutral-50 transition-colors"
        >
          ✕
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={(e) => { e.stopPropagation(); setConfirm(true) }}
      className="text-xs font-medium text-red-600 border border-red-200 bg-transparent rounded-md px-3.5 py-1.5 cursor-pointer hover:bg-red-50 transition-colors"
    >
      Delete
    </button>
  )
}
