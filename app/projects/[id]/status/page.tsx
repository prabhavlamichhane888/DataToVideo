'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'

type Status = 'AWAITING_PAYMENT' | 'QUEUED' | 'RENDERING' | 'COMPLETED' | 'FAILED' | 'DRAFT' | 'PAUSED' | 'CANCELLED'

const STEP_ORDER: Status[] = ['AWAITING_PAYMENT', 'QUEUED', 'RENDERING', 'COMPLETED']

const STATUS_LABELS: Record<Status, string> = {
  DRAFT: 'Draft',
  AWAITING_PAYMENT: 'Awaiting payment',
  QUEUED: 'Queued',
  RENDERING: 'Rendering…',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  PAUSED: 'Paused',
  CANCELLED: 'Cancelled',
}

const TERMINAL: Status[] = ['COMPLETED', 'FAILED', 'PAUSED', 'CANCELLED']

export default function StatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [status, setStatus] = useState<Status | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [renderProgress, setRenderProgress] = useState<number | null>(null)
  const [actionPending, setActionPending] = useState(false)
  const [actionLabel, setActionLabel] = useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status && TERMINAL.includes(status)) return

    const poll = async () => {
      const res = await fetch(`/api/video-status/${id}`)
      if (!res.ok) return
      const data = await res.json()
      setStatus(data.status)
      setVideoUrl(data.videoUrl)
      setRenderProgress(data.renderProgress ?? null)
    }

    poll()
    const interval = setInterval(poll, 3000)
    return () => clearInterval(interval)
  }, [id, status])

  const doAction = async (action: 'cancel' | 'pause' | 'resume') => {
    setActionPending(true)
    setConfirmCancel(false)
    setError(null)
    setActionLabel(
      action === 'cancel' ? 'Cancelling…'
      : action === 'pause' ? 'Pausing…'
      : 'Queuing…'
    )
    try {
      const res = await fetch(`/api/render/${id}/${action}`, { method: 'POST' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(body.error ?? `Failed to ${action}`)
        return
      }
      // Optimistic update — skip extra round-trip
      if (action === 'pause') setStatus('PAUSED')
      else if (action === 'cancel') setStatus('CANCELLED')
      else if (action === 'resume') { setStatus('QUEUED'); setRenderProgress(null) }
    } catch {
      setError('Network error — try again')
    } finally {
      setActionPending(false)
      setActionLabel(null)
    }
  }

  const isDone = status ? TERMINAL.includes(status) : false
  const currentStep = status ? STEP_ORDER.indexOf(status) : -1
  const isActive = status === 'QUEUED' || status === 'RENDERING'
  const canControl = isActive && !actionPending

  return (
    <main style={{
      background: 'var(--dtv-bg)', minHeight: '100vh',
      fontFamily: 'var(--font-syne), sans-serif', color: 'var(--dtv-text)',
      display: 'flex', flexDirection: 'column',
    }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 48px', borderBottom: '1px solid var(--dtv-border)',
      }}>
        <Link href="/" style={{
          fontFamily: 'var(--font-jetbrains), monospace',
          fontSize: '12px', color: 'var(--dtv-cyan)',
          letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none',
        }}>
          DATA<span style={{ color: 'var(--dtv-border-2)', margin: '0 1px' }}>▸</span>VIDEO
        </Link>
        <Link href="/dashboard" style={{
          fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
          color: 'var(--dtv-muted)', textDecoration: 'none',
          letterSpacing: '0.1em', textTransform: 'uppercase',
          border: '1px solid var(--dtv-border)', padding: '7px 16px',
          display: 'flex', alignItems: 'center', gap: '7px',
        }}>
          ← Dashboard
        </Link>
      </nav>

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '60px 24px',
      }}>

        {/* Cancel confirmation overlay */}
        {confirmCancel && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(7,11,18,0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 100,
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
                Cancel render?
              </h2>
              <p style={{ color: 'var(--dtv-muted)', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
                This will stop the render and remove it from the queue. Progress will be lost.
                You can retry later.
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button
                  onClick={() => doAction('cancel')}
                  style={{
                    background: '#f87171', color: 'var(--dtv-bg)',
                    border: 'none', padding: '12px 28px',
                    fontWeight: 700, fontSize: 13, letterSpacing: '0.04em',
                    cursor: 'pointer',
                  }}
                >
                  Yes, cancel it
                </button>
                <button
                  onClick={() => setConfirmCancel(false)}
                  style={{
                    background: 'none', border: '1px solid var(--dtv-border)',
                    color: 'var(--dtv-text)', padding: '12px 20px',
                    fontSize: 13, cursor: 'pointer',
                  }}
                >
                  Keep rendering
                </button>
              </div>
            </div>
          </div>
        )}

        {status === 'COMPLETED' ? (
          <div style={{ textAlign: 'center', maxWidth: 480 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: '#4ade8020', border: '1px solid #4ade8040',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px', fontSize: 28,
            }}>✓</div>
            <h1 style={{ color: '#4ade80', fontSize: 32, fontWeight: 800, margin: '0 0 16px' }}>
              Your video is ready
            </h1>
            <p style={{ color: 'var(--dtv-muted)', fontSize: 15, marginBottom: 36, lineHeight: 1.6 }}>
              Your animated infographic has been rendered and is ready to download.
            </p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href={`/api/download/${id}`} style={{
                background: '#4ade80', color: 'var(--dtv-bg)',
                padding: '14px 32px', textDecoration: 'none',
                fontWeight: 700, fontSize: 15, letterSpacing: '0.04em',
              }}>
                ↓ Download MP4
              </a>
              <Link href="/dashboard" style={{
                background: 'none', border: '1px solid var(--dtv-border)',
                color: 'var(--dtv-text)', padding: '14px 24px', textDecoration: 'none',
                fontSize: 14, letterSpacing: '0.04em',
              }}>
                Back to Dashboard
              </Link>
            </div>
          </div>

        ) : status === 'FAILED' ? (
          <TerminalState
            icon="✗" color="#f87171"
            title="Render failed"
            message="Something went wrong during rendering."
            actionLabel={actionPending ? actionLabel ?? 'Working…' : 'Retry render'}
            onAction={() => doAction('resume')}
            actionPending={actionPending}
          />

        ) : status === 'PAUSED' ? (
          <TerminalState
            icon="⏸" color="#facc15"
            title="Render paused"
            message="The render was paused. Resuming restarts from the beginning."
            actionLabel={actionPending ? actionLabel ?? 'Working…' : '▶ Resume render'}
            onAction={() => doAction('resume')}
            actionPending={actionPending}
          />

        ) : status === 'CANCELLED' ? (
          <TerminalState
            icon="✕" color="#f87171"
            title="Render cancelled"
            message="The render was cancelled. You can retry to start over."
            actionLabel={actionPending ? actionLabel ?? 'Working…' : 'Retry render'}
            onAction={() => doAction('resume')}
            actionPending={actionPending}
          />

        ) : (
          <div style={{ textAlign: 'center', maxWidth: 520, width: '100%' }}>

            {isActive && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10,
                background: '#00d4ff0d', border: '1px solid #00d4ff22',
                padding: '12px 20px', marginBottom: 40,
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: 11, color: '#7ab8cc', letterSpacing: '0.06em',
              }}>
                <span style={{
                  display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
                  background: 'var(--dtv-cyan)', animation: 'pulse 1.5s ease-in-out infinite', flexShrink: 0,
                }} />
                Rendering in background — you can navigate away and it will keep going.
              </div>
            )}

            <div style={{ marginBottom: 48 }}>
              <h1 style={{ color: 'var(--dtv-text-bright)', fontSize: 28, fontWeight: 800, margin: '0 0 10px' }}>
                {actionLabel ?? (status ? STATUS_LABELS[status] : 'Loading…')}
              </h1>
              {!isDone && !actionLabel && (
                <p style={{ color: 'var(--dtv-muted)', fontSize: 14, margin: 0 }}>Checking every 3 seconds</p>
              )}
            </div>

            {/* Progress steps */}
            <div style={{ display: 'flex', gap: 0, width: '100%', marginBottom: 48 }}>
              {STEP_ORDER.map((step, i) => {
                const done = currentStep > i
                const active = currentStep === i
                return (
                  <div key={step} style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{
                      height: 3,
                      background: done ? 'var(--dtv-cyan)' : active ? '#00d4ff33' : 'var(--dtv-border)',
                      marginBottom: 10, position: 'relative', overflow: 'hidden',
                    }}>
                      {active && (
                        <div style={{
                          position: 'absolute', top: 0, left: 0, bottom: 0, width: '30%',
                          background: 'linear-gradient(90deg, transparent, var(--dtv-cyan), transparent)',
                          animation: 'sweep 1.6s linear infinite',
                        }} />
                      )}
                    </div>
                    <span style={{
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                      color: done ? 'var(--dtv-cyan)' : active ? '#7ab8cc' : 'var(--dtv-muted)',
                    }}>
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Render progress bar */}
            {status === 'RENDERING' && renderProgress !== null && (
              <div style={{ marginBottom: 32 }}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8,
                }}>
                  <span style={{
                    fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 10, color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase',
                  }}>Render progress</span>
                  <span style={{
                    fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 18, fontWeight: 700, color: 'var(--dtv-cyan)',
                  }}>{renderProgress}%</span>
                </div>
                <div style={{ height: 4, background: 'var(--dtv-border)', width: '100%', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', background: 'var(--dtv-cyan)',
                    width: `${renderProgress}%`, transition: 'width 0.6s ease',
                  }} />
                </div>
              </div>
            )}

            {/* Spinner */}
            {!isDone && !actionPending && (
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                border: '2px solid var(--dtv-border)', borderTopColor: 'var(--dtv-cyan)',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 40px',
              }} />
            )}

            {/* Error message */}
            {error && (
              <div style={{
                background: '#f8717115', border: '1px solid #f8717133',
                color: '#f87171', padding: '10px 16px', marginBottom: 20,
                fontFamily: 'var(--font-jetbrains), monospace', fontSize: 11,
              }}>
                {error}
              </div>
            )}

            {/* Pause / Cancel controls */}
            {isActive && (
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 24 }}>
                <button
                  onClick={() => doAction('pause')}
                  disabled={!canControl}
                  style={{
                    fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: 'none', border: '1px solid #facc1566',
                    color: canControl ? '#facc15' : 'var(--dtv-muted)',
                    padding: '10px 22px', cursor: canControl ? 'pointer' : 'not-allowed',
                  }}
                >
                  {actionPending && actionLabel === 'Pausing…' ? 'Pausing…' : '⏸ Pause'}
                </button>
                <button
                  onClick={() => setConfirmCancel(true)}
                  disabled={!canControl}
                  style={{
                    fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
                    background: 'none', border: '1px solid #f8717166',
                    color: canControl ? '#f87171' : 'var(--dtv-muted)',
                    padding: '10px 22px', cursor: canControl ? 'pointer' : 'not-allowed',
                  }}
                >
                  {actionPending && actionLabel === 'Cancelling…' ? 'Cancelling…' : '✕ Cancel'}
                </button>
              </div>
            )}

            {isActive && !actionPending && (
              <Link href="/dashboard" style={{
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: 11, color: 'var(--dtv-muted)', textDecoration: 'none',
                letterSpacing: '0.08em', textTransform: 'uppercase',
                border: '1px solid var(--dtv-border)', padding: '10px 20px',
                display: 'inline-block',
              }}>
                ← Go to Dashboard
              </Link>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:0.4} 50%{opacity:1} }
        @keyframes sweep { 0%{transform:translateX(-100%)} 100%{transform:translateX(500%)} }
      `}</style>
    </main>
  )
}

function TerminalState({
  icon, color, title, message, actionLabel, onAction, actionPending,
}: {
  icon: string
  color: string
  title: string
  message: string
  actionLabel: string
  onAction: () => void
  actionPending: boolean
}) {
  return (
    <div style={{ textAlign: 'center', maxWidth: 480 }}>
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        background: `${color}20`, border: `1px solid ${color}40`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 24px', fontSize: 28,
      }}>
        {icon}
      </div>
      <h1 style={{ color, fontSize: 32, fontWeight: 800, margin: '0 0 16px' }}>{title}</h1>
      <p style={{ color: 'var(--dtv-muted)', fontSize: 15, marginBottom: 36 }}>{message}</p>
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={onAction}
          disabled={actionPending}
          style={{
            background: color, color: 'var(--dtv-bg)', border: 'none',
            padding: '14px 28px', fontWeight: 700, fontSize: 14, letterSpacing: '0.04em',
            cursor: actionPending ? 'not-allowed' : 'pointer',
            opacity: actionPending ? 0.6 : 1,
          }}
        >
          {actionLabel}
        </button>
        <Link href="/dashboard" style={{
          background: 'none', border: '1px solid var(--dtv-border)',
          color: 'var(--dtv-text)', padding: '14px 24px', textDecoration: 'none',
          fontSize: 14, letterSpacing: '0.04em',
        }}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
