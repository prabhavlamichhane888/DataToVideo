'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function ProjectActions({
  projectId,
  initialTitle,
}: {
  projectId: string
  initialTitle: string
}) {
  const router = useRouter()
  const [title, setTitle] = useState(initialTitle)
  const [editing, setEditing] = useState(false)
  const [editValue, setEditValue] = useState(initialTitle)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const saveTitle = async () => {
    if (!editValue.trim() || editValue.trim() === title) {
      setEditing(false)
      return
    }
    setSaving(true)
    setError(null)
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: editValue.trim() }),
    })
    setSaving(false)
    if (res.ok) {
      const data = await res.json()
      setTitle(data.title)
      setEditing(false)
    } else {
      const body = await res.json().catch(() => ({}))
      setError(body.error ?? 'Failed to save')
    }
  }

  const deleteProject = async () => {
    setDeleting(true)
    setError(null)
    const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' })
    if (res.ok) {
      router.push('/dashboard')
    } else {
      const body = await res.json().catch(() => ({}))
      setError(body.error ?? 'Failed to delete')
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <>
      {/* Delete confirm overlay */}
      {confirmDelete && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(7,11,18,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div style={{
            background: 'var(--dtv-bg-darker)', border: '1px solid #f8717144',
            padding: '36px 40px', maxWidth: 400, width: '90%', textAlign: 'center',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: '#f8717115', border: '1px solid #f8717133',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 20px', fontSize: 22,
            }}>✕</div>
            <h2 style={{ color: 'var(--dtv-text-bright)', fontSize: 20, fontWeight: 800, margin: '0 0 12px' }}>
              Delete project?
            </h2>
            <p style={{ color: 'var(--dtv-muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
              This permanently removes the project and its video. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                onClick={deleteProject}
                disabled={deleting}
                style={{
                  background: '#f87171', color: 'var(--dtv-bg)',
                  border: 'none', padding: '12px 28px',
                  fontWeight: 700, fontSize: 13, letterSpacing: '0.04em',
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.6 : 1,
                }}
              >
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                style={{
                  background: 'none', border: '1px solid var(--dtv-border)',
                  color: 'var(--dtv-text)', padding: '12px 20px',
                  fontSize: 13, cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Title row */}
      <div style={{ marginBottom: 40 }}>
        {editing ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setEditing(false) }}
              autoFocus
              style={{
                background: 'var(--dtv-bg-darker)', border: '1px solid #00d4ff44',
                color: 'var(--dtv-text-bright)', fontSize: 32, fontWeight: 800,
                letterSpacing: '-0.02em', padding: '6px 12px',
                outline: 'none', flex: 1, fontFamily: 'var(--font-syne), sans-serif',
              }}
            />
            <button
              onClick={saveTitle}
              disabled={saving}
              style={{
                background: 'var(--dtv-cyan)', color: 'var(--dtv-bg)',
                border: 'none', padding: '10px 20px',
                fontWeight: 700, fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.6 : 1,
                fontFamily: 'var(--font-jetbrains), monospace',
                letterSpacing: '0.06em',
              }}
            >
              {saving ? '…' : 'Save'}
            </button>
            <button
              onClick={() => { setEditing(false); setEditValue(title) }}
              style={{
                background: 'none', border: '1px solid var(--dtv-border)',
                color: 'var(--dtv-muted)', padding: '10px 16px',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <h1 style={{
              color: 'var(--dtv-text-bright)', fontSize: 36, fontWeight: 800,
              margin: 0, letterSpacing: '-0.02em', flex: 1,
            }}>
              {title}
            </h1>
            <button
              onClick={() => { setEditValue(title); setEditing(true) }}
              title="Edit title"
              style={{
                background: 'none', border: '1px solid var(--dtv-border)',
                color: 'var(--dtv-muted)', padding: '8px 14px',
                fontSize: 12, cursor: 'pointer', marginTop: 6, flexShrink: 0,
                fontFamily: 'var(--font-jetbrains), monospace',
                letterSpacing: '0.06em',
              }}
            >
              ✎ Edit
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              title="Delete project"
              style={{
                background: 'none', border: '1px solid #f8717133',
                color: '#f87171', padding: '8px 14px',
                fontSize: 12, cursor: 'pointer', marginTop: 6, flexShrink: 0,
                fontFamily: 'var(--font-jetbrains), monospace',
                letterSpacing: '0.06em',
              }}
            >
              ✕ Delete
            </button>
          </div>
        )}
        {error && (
          <p style={{ color: '#f87171', fontSize: 12, marginTop: 8, fontFamily: 'var(--font-jetbrains), monospace' }}>
            {error}
          </p>
        )}
      </div>
    </>
  )
}
