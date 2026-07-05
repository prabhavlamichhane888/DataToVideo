'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'

export default function DeleteProjectButton({ projectId, status }: { projectId: string; status: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isActive = ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING'].includes(status)

  const doDelete = async () => {
    setDeleting(true)
    setError(null)
    const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
    if (res.ok) {
      router.refresh()
    } else {
      const body = await res.json().catch(() => ({}))
      setError(body.error ?? 'Failed to delete')
      setDeleting(false)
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

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!deleting) { setOpen(v); if (!v) setError(null) } }}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(true) }}
        className="text-xs font-medium text-red-600 border border-red-200 bg-transparent rounded-md px-3.5 py-1.5 cursor-pointer hover:bg-red-50 transition-colors"
      >
        Delete
      </button>
      <DialogContent onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Delete project?</DialogTitle>
          <DialogDescription>This permanently deletes the project and its rendered video, if any. This can&apos;t be undone.</DialogDescription>
        </DialogHeader>
        {error && <p className="text-[11px] text-red-600">{error}</p>}
        <DialogFooter>
          <DialogClose asChild>
            <button
              disabled={deleting}
              className="text-xs text-neutral-600 border border-neutral-200 bg-transparent rounded-md px-3.5 py-1.5 cursor-pointer hover:bg-neutral-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
          </DialogClose>
          <button
            onClick={doDelete}
            disabled={deleting}
            className="text-xs font-bold bg-red-600 text-white rounded-md px-3.5 py-1.5 cursor-pointer hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed border-0"
          >
            {deleting ? 'Deleting…' : 'Confirm'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
