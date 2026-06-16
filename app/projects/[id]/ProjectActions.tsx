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
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
        }}>
          <div style={{
            background: '#fff', border: '1px solid #EBEBEB', borderRadius: '12px',
            padding: '36px 40px', maxWidth: 400, width: '90%', textAlign: 'center',
            boxShadow: '0 20px 60px rgba(0,0,0,0.12)',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              background: '#FEF2F2', border: '1px solid #FECACA',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 20px', fontSize: 20, color: '#DC2626',
            }}>✕</div>
            <h2 style={{ color: '#111', fontSize: 20, fontWeight: 800, margin: '0 0 12px', letterSpacing: '-0.02em' }}>
              Delete project?
            </h2>
            <p style={{ color: '#555', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
              This permanently removes the project and its video. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                onClick={deleteProject}
                disabled={deleting}
                style={{
                  background: '#DC2626', color: '#fff',
                  border: 'none', borderRadius: '8px', padding: '12px 28px',
                  fontWeight: 700, fontSize: 13,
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
                  background: 'none', border: '1px solid #EBEBEB', borderRadius: '8px',
                  color: '#111', padding: '12px 20px',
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
                background: '#fff', border: '1px solid #FF2020', borderRadius: '8px',
                color: '#111', fontSize: 32, fontWeight: 800,
                letterSpacing: '-0.03em', padding: '6px 12px',
                outline: 'none', flex: 1,
              }}
            />
            <button
              onClick={saveTitle}
              disabled={saving}
              style={{
                background: '#FF2020', color: '#fff',
                border: 'none', borderRadius: '8px', padding: '10px 20px',
                fontWeight: 700, fontSize: 13, cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.6 : 1,
              }}
            >
              {saving ? '…' : 'Save'}
            </button>
            <button
              onClick={() => { setEditing(false); setEditValue(title) }}
              style={{
                background: 'none', border: '1px solid #EBEBEB', borderRadius: '8px',
                color: '#555', padding: '10px 16px',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
            <h1 style={{
              color: '#111', fontSize: 36, fontWeight: 800,
              margin: 0, letterSpacing: '-0.03em', flex: 1,
            }}>
              {title}
            </h1>
            <button
              onClick={() => { setEditValue(title); setEditing(true) }}
              title="Edit title"
              style={{
                background: 'none', border: '1px solid #EBEBEB', borderRadius: '6px',
                color: '#555', padding: '8px 14px',
                fontSize: 12, cursor: 'pointer', marginTop: 6, flexShrink: 0,
              }}
            >
              ✎ Edit
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              title="Delete project"
              style={{
                background: 'none', border: '1px solid #FECACA', borderRadius: '6px',
                color: '#DC2626', padding: '8px 14px',
                fontSize: 12, cursor: 'pointer', marginTop: 6, flexShrink: 0,
              }}
            >
              ✕ Delete
            </button>
          </div>
        )}
        {error && (
          <p style={{ color: '#DC2626', fontSize: 12, marginTop: 8 }}>
            {error}
          </p>
        )}
      </div>
    </>
  )
}
