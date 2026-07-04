'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from '@/app/lib/auth-client'
import UserMenu from '@/app/components/UserMenu'

type Status = 'AWAITING_PAYMENT' | 'QUEUED' | 'GENERATING' | 'FINALIZING' | 'RETRYING' | 'COMPLETED' | 'FAILED' | 'DRAFT' | 'PAUSED' | 'CANCELLED'

const STEP_ORDER: Status[] = ['AWAITING_PAYMENT', 'QUEUED', 'GENERATING', 'FINALIZING', 'COMPLETED']

const STATUS_LABELS: Record<Status, string> = {
  DRAFT: 'Draft',
  AWAITING_PAYMENT: 'Awaiting payment',
  QUEUED: 'Queued',
  GENERATING: 'Rendering…',
  FINALIZING: 'Finalizing…',
  RETRYING: 'Retrying…',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  PAUSED: 'Paused',
  CANCELLED: 'Cancelled',
}

const TERMINAL: Status[] = ['COMPLETED', 'FAILED', 'PAUSED', 'CANCELLED']

export default function StatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { data: session } = useSession()
  const [status, setStatus] = useState<Status | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [renderProgress, setRenderProgress] = useState<number | null>(null)
  const [failureReason, setFailureReason] = useState<string | null>(null)
  const [actionPending, setActionPending] = useState(false)
  const [actionLabel, setActionLabel] = useState<string | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status && TERMINAL.includes(status)) return

    const es = new EventSource(`/api/render/${id}/stream`)
    es.onmessage = (e) => {
      const data = JSON.parse(e.data)
      setStatus(data.status)
      setVideoUrl(data.videoUrl)
      setRenderProgress(data.renderProgress ?? null)
      setFailureReason(data.failureReason ?? null)
    }
    es.onerror = () => es.close()
    return () => es.close()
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
      if (action === 'pause') setStatus('PAUSED')
      else if (action === 'cancel') setStatus('CANCELLED')
      else if (action === 'resume') { setStatus('QUEUED'); setRenderProgress(null) }
    } catch {
      setError('Network error. Try again.')
    } finally {
      setActionPending(false)
      setActionLabel(null)
    }
  }

  const isDone = status ? TERMINAL.includes(status) : false
  // RETRYING has no step of its own in the stepper — it's a transient state between
  // BullMQ attempts, shown at the same position as GENERATING.
  const currentStep = status ? STEP_ORDER.indexOf(status === 'RETRYING' ? 'GENERATING' : status) : -1
  const isActive = status === 'QUEUED' || status === 'GENERATING' || status === 'FINALIZING' || status === 'RETRYING'
  const canControl = isActive && !actionPending

  return (
    <main style={{
      background: '#fff', minHeight: '100vh',
      fontFamily: 'var(--font-jakarta), sans-serif', color: '#111',
      display: 'flex', flexDirection: 'column',
    }}>
      <style>{`
        .st-nav { padding: 0 32px; }
        .st-content { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 24px; }
        @media (max-width: 768px) { .st-nav { padding: 0 20px; } .st-content { padding: 48px 20px; } }
        @media (max-width: 640px) { .st-nav { padding: 0 16px; } .st-content { padding: 36px 16px; } }
        @media (max-width: 400px) { .st-content { padding: 28px 14px; } }
      `}</style>
      <nav className="st-nav" style={{
        position: 'sticky', top: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: '56px',
        background: '#fff', borderBottom: '1px solid #EBEBEB',
      }}>
        <Link href="/" style={{
          display: 'flex', alignItems: 'center', gap: 9,
          fontWeight: 800, fontSize: 16, color: '#111',
          letterSpacing: '-0.03em', textDecoration: 'none',
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="24" height="24" style={{ flexShrink: 0 }}>
            <rect width="32" height="32" rx="7" fill="#FF2020"/>
            <path d="M5 6 L5 26 L10 26 L10 21 L25 16 L10 11 L10 6 Z" fill="white"/>
          </svg>
          Data<span style={{ color: '#FF2020' }}>To</span>Video
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/dashboard" style={{
            fontSize: '13.5px', fontWeight: 500, color: '#555',
            textDecoration: 'none', border: '1px solid #EBEBEB',
            padding: '7px 16px', borderRadius: '6px',
            display: 'flex', alignItems: 'center', gap: 7,
          }}>
            ← Dashboard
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

      <div className="st-content">

        {/* Cancel confirmation overlay */}
        {confirmCancel && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 100,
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
                Cancel render?
              </h2>
              <p style={{ color: '#555', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
                This will stop the render and remove it from the queue. Progress will be lost.
                You can retry later.
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button
                  onClick={() => doAction('cancel')}
                  style={{
                    background: '#DC2626', color: '#fff',
                    border: 'none', borderRadius: '8px', padding: '12px 28px',
                    fontWeight: 700, fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  Yes, cancel it
                </button>
                <button
                  onClick={() => setConfirmCancel(false)}
                  style={{
                    background: 'none', border: '1px solid #EBEBEB', borderRadius: '8px',
                    color: '#111', padding: '12px 20px',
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
              background: '#F0FDF4', border: '1px solid #BBF7D0',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px', fontSize: 28, color: '#16A34A',
            }}>✓</div>
            <h1 style={{ color: '#16A34A', fontSize: 32, fontWeight: 800, margin: '0 0 16px', letterSpacing: '-0.03em' }}>
              Your video is ready
            </h1>
            <p style={{ color: '#555', fontSize: 15, marginBottom: 36, lineHeight: 1.6 }}>
              Your animated infographic has been rendered and is ready to download.
            </p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href={`/api/download/${id}`} style={{
                background: '#FF2020', color: '#fff',
                padding: '14px 32px', textDecoration: 'none',
                fontWeight: 700, fontSize: 15, borderRadius: '8px',
                boxShadow: '0 4px 16px rgba(255,32,32,0.24)',
              }}>
                ↓ Download MP4
              </a>
              <Link href="/dashboard" style={{
                background: 'none', border: '1px solid #EBEBEB', borderRadius: '8px',
                color: '#111', padding: '14px 24px', textDecoration: 'none',
                fontSize: 14,
              }}>
                Back to Dashboard
              </Link>
            </div>
          </div>

        ) : status === 'FAILED' ? (
          <TerminalState
            icon="✗" color="#DC2626" bg="#FEF2F2" borderColor="#FECACA"
            title="Render failed"
            message={failureReason ?? 'Something went wrong during rendering.'}
            actionLabel={actionPending ? actionLabel ?? 'Working…' : 'Retry render'}
            onAction={() => doAction('resume')}
            actionPending={actionPending}
          />

        ) : status === 'PAUSED' ? (
          <TerminalState
            icon="⏸" color="#CA8A04" bg="#FEFCE8" borderColor="#FDE68A"
            title="Render paused"
            message="The render was paused. Resuming restarts from the beginning."
            actionLabel={actionPending ? actionLabel ?? 'Working…' : '▶ Resume render'}
            onAction={() => doAction('resume')}
            actionPending={actionPending}
          />

        ) : status === 'CANCELLED' ? (
          <TerminalState
            icon="✕" color="#DC2626" bg="#FEF2F2" borderColor="#FECACA"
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
                background: '#FFF2F2', border: '1px solid #FFCACA',
                borderRadius: '8px', padding: '12px 20px', marginBottom: 40,
                fontSize: 13, color: '#FF2020',
              }}>
                <span style={{
                  display: 'inline-block', width: 7, height: 7, borderRadius: '50%',
                  background: '#FF2020', animation: 'pulse 1.5s ease-in-out infinite', flexShrink: 0,
                }} />
                Rendering in background. You can navigate away and it will keep going.
              </div>
            )}

            <div style={{ marginBottom: 48 }}>
              <h1 style={{ color: '#111', fontSize: 28, fontWeight: 800, margin: '0 0 10px', letterSpacing: '-0.03em' }}>
                {actionLabel ?? (status ? STATUS_LABELS[status] : 'Loading…')}
              </h1>
              {!isDone && !actionLabel && (
                <p style={{ color: '#999', fontSize: 14, margin: 0 }}>Checking every 3 seconds</p>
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
                      background: done ? '#FF2020' : active ? '#FFCACA' : '#EBEBEB',
                      marginBottom: 10, position: 'relative', overflow: 'hidden',
                      borderRadius: '2px',
                    }}>
                      {active && (
                        <div style={{
                          position: 'absolute', top: 0, left: 0, bottom: 0, width: '30%',
                          background: 'linear-gradient(90deg, transparent, #FF2020, transparent)',
                          animation: 'sweep 1.6s linear infinite',
                        }} />
                      )}
                    </div>
                    <span style={{
                      fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase',
                      color: done ? '#FF2020' : active ? '#FF6060' : '#999',
                      fontWeight: done || active ? 700 : 400,
                    }}>
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Render progress bar */}
            {(status === 'GENERATING' || status === 'FINALIZING') && renderProgress !== null && (
              <div style={{ marginBottom: 32 }}>
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8,
                }}>
                  <span style={{ fontSize: 11, color: '#999', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Render progress
                  </span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: '#FF2020' }}>{renderProgress}%</span>
                </div>
                <div style={{ height: 6, background: '#EBEBEB', width: '100%', overflow: 'hidden', borderRadius: '3px' }}>
                  <div style={{
                    height: '100%', background: '#FF2020', borderRadius: '3px',
                    width: `${renderProgress}%`, transition: 'width 0.6s ease',
                  }} />
                </div>
              </div>
            )}

            {/* Spinner */}
            {!isDone && !actionPending && (
              <div style={{
                width: 36, height: 36, borderRadius: '50%',
                border: '3px solid #EBEBEB', borderTopColor: '#FF2020',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 40px',
              }} />
            )}

            {/* Error message */}
            {error && (
              <div style={{
                background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '8px',
                color: '#DC2626', padding: '10px 16px', marginBottom: 20,
                fontSize: 13,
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
                    fontSize: 13, fontWeight: 600,
                    background: 'none', border: '1px solid #FDE68A', borderRadius: '6px',
                    color: canControl ? '#CA8A04' : '#999',
                    padding: '10px 22px', cursor: canControl ? 'pointer' : 'not-allowed',
                  }}
                >
                  {actionPending && actionLabel === 'Pausing…' ? 'Pausing…' : '⏸ Pause'}
                </button>
                <button
                  onClick={() => setConfirmCancel(true)}
                  disabled={!canControl}
                  style={{
                    fontSize: 13, fontWeight: 600,
                    background: 'none', border: '1px solid #FECACA', borderRadius: '6px',
                    color: canControl ? '#DC2626' : '#999',
                    padding: '10px 22px', cursor: canControl ? 'pointer' : 'not-allowed',
                  }}
                >
                  {actionPending && actionLabel === 'Cancelling…' ? 'Cancelling…' : '✕ Cancel'}
                </button>
              </div>
            )}

            {isActive && !actionPending && (
              <Link href="/dashboard" style={{
                fontSize: 13, color: '#999', textDecoration: 'none',
                border: '1px solid #EBEBEB', borderRadius: '6px', padding: '10px 20px',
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
  icon, color, bg, borderColor, title, message, actionLabel, onAction, actionPending,
}: {
  icon: string
  color: string
  bg: string
  borderColor: string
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
        background: bg, border: `1px solid ${borderColor}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 24px', fontSize: 28, color,
      }}>
        {icon}
      </div>
      <h1 style={{ color, fontSize: 32, fontWeight: 800, margin: '0 0 16px', letterSpacing: '-0.03em' }}>{title}</h1>
      <p style={{ color: '#555', fontSize: 15, marginBottom: 36, lineHeight: 1.6 }}>{message}</p>
      <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={onAction}
          disabled={actionPending}
          style={{
            background: color, color: '#fff', border: 'none', borderRadius: '8px',
            padding: '14px 28px', fontWeight: 700, fontSize: 14,
            cursor: actionPending ? 'not-allowed' : 'pointer',
            opacity: actionPending ? 0.6 : 1,
          }}
        >
          {actionLabel}
        </button>
        <Link href="/dashboard" style={{
          background: 'none', border: '1px solid #EBEBEB', borderRadius: '8px',
          color: '#111', padding: '14px 24px', textDecoration: 'none',
          fontSize: 14,
        }}>
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
