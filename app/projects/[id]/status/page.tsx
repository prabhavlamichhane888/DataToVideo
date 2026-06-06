'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'

type Status = 'AWAITING_PAYMENT' | 'QUEUED' | 'RENDERING' | 'COMPLETED' | 'FAILED' | 'DRAFT'

const STEP_ORDER: Status[] = ['AWAITING_PAYMENT', 'QUEUED', 'RENDERING', 'COMPLETED']

const STATUS_LABELS: Record<Status, string> = {
  DRAFT: 'Draft',
  AWAITING_PAYMENT: 'Awaiting payment',
  QUEUED: 'Queued',
  RENDERING: 'Rendering…',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
}

export default function StatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [status, setStatus] = useState<Status | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)

  useEffect(() => {
    const poll = async () => {
      const res = await fetch(`/api/video-status/${id}`)
      if (!res.ok) return
      const data = await res.json()
      setStatus(data.status)
      setVideoUrl(data.videoUrl)
    }

    poll()
    const interval = setInterval(() => {
      if (status === 'COMPLETED' || status === 'FAILED') return
      poll()
    }, 3000)

    return () => clearInterval(interval)
  }, [id, status])

  const isDone = status === 'COMPLETED' || status === 'FAILED'
  const currentStep = status ? STEP_ORDER.indexOf(status) : -1

  return (
    <main style={{
      background: '#070b12', minHeight: '100vh',
      fontFamily: 'var(--font-syne), sans-serif', color: '#c8d4e8',
      display: 'flex', flexDirection: 'column',
    }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 48px', borderBottom: '1px solid #1a2638',
      }}>
        <Link href="/" style={{
          fontFamily: 'var(--font-jetbrains), monospace',
          fontSize: '12px', color: '#00d4ff',
          letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none',
        }}>
          DATA<span style={{ color: '#243248', margin: '0 1px' }}>▸</span>VIDEO
        </Link>
        <Link href="/dashboard" style={{
          fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
          color: '#4a607a', textDecoration: 'none',
          letterSpacing: '0.1em', textTransform: 'uppercase',
          border: '1px solid #1a2638', padding: '7px 16px',
        }}>
          My Projects
        </Link>
      </nav>

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', padding: '60px 24px',
      }}>
        {status === 'COMPLETED' ? (
          <div style={{ textAlign: 'center', maxWidth: 480 }}>
            <div style={{ fontSize: 64, marginBottom: 24 }}>✓</div>
            <h1 style={{ color: '#4ade80', fontSize: 32, fontWeight: 800, margin: '0 0 16px' }}>
              Your video is ready
            </h1>
            <p style={{ color: '#4a607a', fontSize: 15, marginBottom: 36, lineHeight: 1.6 }}>
              Your animated infographic has been rendered and is ready to download.
            </p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a
                href={`/api/download/${id}`}
                style={{
                  background: '#4ade80', color: '#070b12',
                  padding: '14px 32px', textDecoration: 'none',
                  fontWeight: 700, fontSize: 15, letterSpacing: '0.04em',
                }}
              >
                ↓ Download MP4
              </a>
              <Link href={`/projects/${id}`} style={{
                background: 'none', border: '1px solid #1a2638',
                color: '#c8d4e8', padding: '14px 24px', textDecoration: 'none',
                fontSize: 14, letterSpacing: '0.04em',
              }}>
                View project
              </Link>
            </div>
          </div>
        ) : status === 'FAILED' ? (
          <div style={{ textAlign: 'center', maxWidth: 480 }}>
            <div style={{ fontSize: 64, marginBottom: 24 }}>✗</div>
            <h1 style={{ color: '#f87171', fontSize: 32, fontWeight: 800, margin: '0 0 16px' }}>
              Render failed
            </h1>
            <p style={{ color: '#4a607a', fontSize: 15, marginBottom: 36 }}>
              Something went wrong during rendering. Contact support if this keeps happening.
            </p>
            <Link href="/dashboard" style={{
              background: '#f87171', color: '#070b12',
              padding: '14px 28px', textDecoration: 'none',
              fontWeight: 700, fontSize: 14,
            }}>
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div style={{ textAlign: 'center', maxWidth: 480, width: '100%' }}>
            <div style={{ marginBottom: 48 }}>
              <h1 style={{ color: '#e8edf5', fontSize: 28, fontWeight: 800, margin: '0 0 12px' }}>
                {status ? STATUS_LABELS[status] : 'Loading…'}
              </h1>
              {!isDone && (
                <p style={{ color: '#4a607a', fontSize: 14 }}>
                  Checking status every 3 seconds…
                </p>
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
                      height: 4,
                      background: done ? '#00d4ff' : active ? '#00d4ff66' : '#1a2638',
                      marginBottom: 10,
                      position: 'relative',
                    }}>
                      {active && (
                        <div style={{
                          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                          background: 'linear-gradient(90deg, #00d4ff, transparent)',
                          animation: 'pulse 1.5s infinite',
                        }} />
                      )}
                    </div>
                    <span style={{
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase',
                      color: done ? '#00d4ff' : active ? '#7ab8cc' : '#2a3a50',
                    }}>
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Spinner */}
            {!isDone && (
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                border: '3px solid #1a2638', borderTopColor: '#00d4ff',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto',
              }} />
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:0.4} 50%{opacity:1} }
      `}</style>
    </main>
  )
}
