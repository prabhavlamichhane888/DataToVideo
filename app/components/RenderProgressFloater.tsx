'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'

type RenderStatus = 'QUEUED' | 'GENERATING' | 'FINALIZING' | 'RETRYING' | 'COMPLETED' | 'FAILED' | 'PAUSED' | 'CANCELLED'
const BUSY_STATUSES: RenderStatus[] = ['GENERATING', 'FINALIZING', 'RETRYING']

interface ActiveRender {
  projectId: string
  title: string
  templateId: string
  status: RenderStatus
  renderProgress?: number | null
  finalStatus?: 'COMPLETED' | 'FAILED'
  dismissAt?: number
}

const DISMISS_DELAY = 6000

export default function RenderProgressFloater() {
  const [renders, setRenders] = useState<ActiveRender[]>([])
  const [expanded, setExpanded] = useState(true)
  const prevIdsRef = useRef<Set<string>>(new Set())
  // Ids dismissed via the header ✕ — PAUSED rows sit in ACTIVE_STATUSES forever, so
  // without this the next poll would just bring them right back.
  const dismissedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    let cancelled = false
    const es = new EventSource('/api/active-renders/stream')

    es.onmessage = async (e) => {
      if (cancelled) return
      const { projects: allProjects } = JSON.parse(e.data) as { projects: ActiveRender[] }
      const projects = allProjects.filter((p) => !dismissedRef.current.has(p.projectId))

      const activeIds = new Set(projects.map((p: ActiveRender) => p.projectId))

      // Detect disappeared renders (transitioned to a terminal state)
      const vanished = [...prevIdsRef.current].filter((id) => !activeIds.has(id))
      for (const id of vanished) {
        const statusRes = await fetch(`/api/video-status/${id}`)
        if (!statusRes.ok) continue
        const { status } = await statusRes.json()
        if (cancelled) return
        if (status === 'COMPLETED' || status === 'FAILED') {
          setRenders((prev) =>
            prev.map((r) =>
              r.projectId === id
                ? { ...r, status, finalStatus: status, dismissAt: Date.now() + DISMISS_DELAY }
                : r
            )
          )
          setTimeout(() => {
            setRenders((prev) => prev.filter((r) => r.projectId !== id))
          }, DISMISS_DELAY)
        } else if (status === 'CANCELLED') {
          setRenders((prev) => prev.filter((r) => r.projectId !== id))
        }
      }

      prevIdsRef.current = activeIds

      setRenders((prev) => {
        const existingIds = new Set(prev.map((r) => r.projectId))
        const incoming = projects.filter((p: ActiveRender) => !existingIds.has(p.projectId))
        const updated = prev.map((r) => {
          const fresh = projects.find((p: ActiveRender) => p.projectId === r.projectId)
          return fresh ? { ...r, status: fresh.status, renderProgress: fresh.renderProgress } : r
        })
        return [...updated, ...incoming]
      })
    }

    es.onerror = () => {}

    return () => {
      cancelled = true
      es.close()
    }
  }, [])

  const removeRender = (projectId: string) =>
    setRenders((prev) => prev.filter((r) => r.projectId !== projectId))

  const dismissAll = () => {
    renders.forEach((r) => dismissedRef.current.add(r.projectId))
    setRenders([])
  }

  const activeCount = renders.filter((r) => !r.finalStatus && r.status !== 'PAUSED').length

  if (renders.length === 0) return null

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        fontFamily: 'var(--font-syne), sans-serif',
        width: 320,
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        border: '1px solid var(--dtv-border)',
        background: 'var(--dtv-bg-darker)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        onClick={() => setExpanded((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          cursor: 'pointer',
          background: 'var(--dtv-bg-darker)',
          borderBottom: expanded ? '1px solid var(--dtv-border)' : 'none',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              display: 'inline-block',
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: activeCount > 0 ? 'var(--dtv-cyan)' : '#4ade80',
              boxShadow: activeCount > 0 ? '0 0 6px var(--dtv-cyan)' : '0 0 6px #4ade80',
              animation: activeCount > 0 ? 'floaterPulse 1.5s ease-in-out infinite' : 'none',
            }}
          />
          <span
            style={{
              fontFamily: 'var(--font-jetbrains), monospace',
              fontSize: 11,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--dtv-text)',
            }}
          >
            {activeCount > 0 ? `${activeCount} rendering` : 'Render complete'}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: 14, color: 'var(--dtv-muted)', lineHeight: 1 }}>
            {expanded ? '▾' : '▴'}
          </span>
          <span
            onClick={(e) => { e.stopPropagation(); dismissAll() }}
            style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: 13, color: 'var(--dtv-muted)', lineHeight: 1, cursor: 'pointer' }}
          >
            ✕
          </span>
        </div>
      </div>

      {/* Render list */}
      {expanded && (
        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {renders.map((r) => (
            <RenderItem key={r.projectId} render={r} onRemove={removeRender} />
          ))}
        </div>
      )}

      <style>{`
        @keyframes floaterPulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
        @keyframes floaterSweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(400%); } }
      `}</style>
    </div>
  )
}

function RenderItem({
  render,
  onRemove,
}: {
  render: ActiveRender
  onRemove: (id: string) => void
}) {
  const [actionPending, setActionPending] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const isDone = render.finalStatus === 'COMPLETED'
  const isFailed = render.finalStatus === 'FAILED'
  const isRendering = BUSY_STATUSES.includes(render.status) && !render.finalStatus
  const isQueued = render.status === 'QUEUED' && !render.finalStatus
  const isPaused = render.status === 'PAUSED' && !render.finalStatus
  const isActive = (isRendering || isQueued) && !actionPending

  const barColor = isFailed ? '#f87171' : isDone ? '#4ade80' : 'var(--dtv-cyan)'
  const hasProgress = isRendering && render.renderProgress !== null && render.renderProgress !== undefined
  const statusWord = render.status === 'FINALIZING' ? 'finalizing' : render.status === 'RETRYING' ? 'retrying' : 'rendering'

  const doAction = async (action: 'cancel' | 'pause' | 'resume', e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setConfirmCancel(false)
    setActionPending(true)
    try {
      await fetch(`/api/render/${render.projectId}/${action}`, { method: 'POST' })
      if (action === 'cancel') onRemove(render.projectId)
    } catch {}
    setActionPending(false)
  }

  return (
    <div style={{ borderBottom: '1px solid var(--dtv-bg-darker)' }}>
      <Link
        href={`/projects/${render.projectId}/status`}
        style={{ textDecoration: 'none', display: 'block' }}
      >
        <div
          style={{ padding: '14px 16px 10px', transition: 'background 0.15s', cursor: 'pointer' }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'var(--dtv-bg-darker)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = 'transparent' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
            <span style={{
              color: 'var(--dtv-text-bright)', fontSize: 13, fontWeight: 600,
              flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingRight: 8,
            }}>
              {render.title}
            </span>
            <span style={{
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: 9,
              letterSpacing: '0.08em', textTransform: 'uppercase', flexShrink: 0,
              color: isFailed ? '#f87171' : isDone ? '#4ade80' : isPaused ? '#facc15' : isRendering ? 'var(--dtv-cyan)' : 'var(--dtv-muted)',
            }}>
              {isFailed ? 'failed' : isDone ? 'done' : isPaused ? 'paused' : hasProgress ? `${render.renderProgress}%` : isRendering ? statusWord : 'queued'}
            </span>
          </div>

          {/* Progress track */}
          <div style={{ height: 3, background: 'var(--dtv-border)', overflow: 'hidden', position: 'relative' }}>
            {isDone || isFailed ? (
              <div style={{ height: '100%', width: isDone ? '100%' : '60%', background: barColor, transition: 'width 0.4s ease' }} />
            ) : hasProgress ? (
              <div style={{ height: '100%', width: `${render.renderProgress}%`, background: barColor, transition: 'width 0.6s ease' }} />
            ) : isRendering ? (
              <div style={{
                position: 'absolute', inset: 0, width: '30%',
                background: `linear-gradient(90deg, transparent 0%, ${barColor}99 40%, ${barColor} 50%, ${barColor}99 60%, transparent 100%)`,
                animation: 'floaterSweep 1.6s linear infinite',
              }} />
            ) : (
              <div style={{ height: '100%', width: '15%', background: 'var(--dtv-surface)', animation: 'floaterPulse 2s ease-in-out infinite' }} />
            )}
          </div>

          <div style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: 9, color: 'var(--dtv-muted)', letterSpacing: '0.06em', marginTop: 6 }}>
            {render.templateId}
          </div>
        </div>
      </Link>

      {/* Resume button for paused renders */}
      {isPaused && (
        <div style={{ padding: '0 16px 12px' }}>
          <button
            onClick={(e) => doAction('resume', e)}
            disabled={actionPending}
            style={{
              width: '100%', fontFamily: 'var(--font-jetbrains), monospace',
              fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
              background: 'var(--dtv-bg-darker)', border: '1px solid #facc1530',
              color: actionPending ? 'var(--dtv-muted)' : '#facc15',
              padding: '6px 0', cursor: actionPending ? 'not-allowed' : 'pointer',
            }}
          >
            {actionPending ? '…' : '▶ Resume'}
          </button>
        </div>
      )}

      {/* Action buttons — outside Link to prevent navigation */}
      {(isRendering || isQueued) && (
        <>
          {confirmCancel ? (
            <div style={{
              padding: '10px 16px 12px', background: '#0b0f1a',
              borderTop: '1px solid var(--dtv-border)',
            }}>
              <p style={{
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: 9, color: '#f87171', letterSpacing: '0.06em',
                margin: '0 0 8px', textTransform: 'uppercase',
              }}>
                Cancel and lose progress?
              </p>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={(e) => doAction('cancel', e)}
                  style={{
                    flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: '#f87171', border: 'none', color: 'var(--dtv-bg)',
                    padding: '7px 0', cursor: 'pointer', fontWeight: 700,
                  }}
                >
                  Yes, cancel
                </button>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmCancel(false) }}
                  style={{
                    flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: 'var(--dtv-bg-darker)', border: '1px solid var(--dtv-border)', color: 'var(--dtv-muted)',
                    padding: '7px 0', cursor: 'pointer',
                  }}
                >
                  Keep going
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 1, padding: '0 16px 12px' }}>
              <button
                onClick={(e) => doAction('pause', e)}
                disabled={!isActive}
                style={{
                  flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
                  fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                  background: 'var(--dtv-bg-darker)', border: '1px solid #facc1530',
                  color: isActive ? '#facc15' : 'var(--dtv-muted)',
                  padding: '6px 0', cursor: isActive ? 'pointer' : 'not-allowed',
                }}
              >
                {actionPending ? '…' : '⏸ Pause'}
              </button>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmCancel(true) }}
                disabled={!isActive}
                style={{
                  flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
                  fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                  background: 'var(--dtv-bg-darker)', border: '1px solid #f8717130',
                  color: isActive ? '#f87171' : 'var(--dtv-muted)',
                  padding: '6px 0', cursor: isActive ? 'pointer' : 'not-allowed',
                }}
              >
                ✕ Cancel
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
