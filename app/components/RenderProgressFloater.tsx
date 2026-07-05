'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useJobQueue, type RenderStatus, type TrackedJob } from '@/app/context/JobQueueContext'

const BUSY_STATUSES: RenderStatus[] = ['GENERATING', 'FINALIZING', 'RETRYING']

export default function RenderProgressFloater() {
  const { trackedJobs: renders, removeJob } = useJobQueue()
  const [expanded, setExpanded] = useState(true)

  const dismissAll = () => renders.forEach((r) => removeJob(r.projectId))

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
            <RenderItem key={r.projectId} render={r} onRemove={removeJob} />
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
  render: TrackedJob
  onRemove: (id: string) => void
}) {
  const [pendingAction, setPendingAction] = useState<'cancel' | 'pause' | 'resume' | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const actionPending = pendingAction !== null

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
    setPendingAction(action)
    try {
      await fetch(`/api/render/${render.projectId}/${action}`, { method: 'POST' })
      if (action === 'cancel') onRemove(render.projectId)
    } catch {}
    setPendingAction(null)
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

      {/* Resume + Cancel for paused renders */}
      {isPaused && !confirmCancel && (
        <div style={{ display: 'flex', gap: 6, padding: '0 16px 12px' }}>
          <button
            onClick={(e) => doAction('resume', e)}
            disabled={actionPending}
            style={{
              flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
              fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
              background: 'var(--dtv-bg-darker)', border: '1px solid #facc1530',
              color: actionPending ? 'var(--dtv-muted)' : '#facc15',
              padding: '6px 0', cursor: actionPending ? 'not-allowed' : 'pointer',
            }}
          >
            {pendingAction === 'resume' ? 'Resuming…' : '▶ Resume'}
          </button>
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmCancel(true) }}
            disabled={actionPending}
            style={{
              flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
              fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
              background: 'var(--dtv-bg-darker)', border: '1px solid #f8717130',
              color: actionPending ? 'var(--dtv-muted)' : '#f87171',
              padding: '6px 0', cursor: actionPending ? 'not-allowed' : 'pointer',
            }}
          >
            ✕ Cancel
          </button>
        </div>
      )}

      {/* Action buttons — outside Link to prevent navigation */}
      {(isRendering || isQueued || isPaused) && (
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
                  disabled={actionPending}
                  style={{
                    flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: '#f87171', border: 'none', color: 'var(--dtv-bg)',
                    padding: '7px 0', cursor: actionPending ? 'not-allowed' : 'pointer', fontWeight: 700,
                    opacity: actionPending ? 0.6 : 1,
                  }}
                >
                  {pendingAction === 'cancel' ? 'Cancelling…' : 'Yes, cancel'}
                </button>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmCancel(false) }}
                  disabled={actionPending}
                  style={{
                    flex: 1, fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: 'var(--dtv-bg-darker)', border: '1px solid var(--dtv-border)', color: 'var(--dtv-muted)',
                    padding: '7px 0', cursor: actionPending ? 'not-allowed' : 'pointer',
                  }}
                >
                  Keep going
                </button>
              </div>
            </div>
          ) : (isRendering || isQueued) && (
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
                {pendingAction === 'pause' ? 'Pausing…' : '⏸ Pause'}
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
