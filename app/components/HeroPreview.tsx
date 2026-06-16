'use client'

import { useEffect, useRef, useState } from 'react'

const CARDS = [
  { stat: '99.9%', sub: 'OF PEOPLE', lbl: 'Ultra Rare' },
  { stat: '37.2T', sub: 'CELLS IN YOU', lbl: 'Complexity' },
  { stat: '1 in 100', sub: 'WORLDWIDE', lbl: 'Very Rare' },
  { stat: '7.04B', sub: 'HEARTBEATS', lbl: 'Lifetime' },
]

const DURATION = 28 // seconds (matches mp3 length)

function fmt(secs: number) {
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `0${m}:${String(s).padStart(2, '0')}`
}

export default function HeroPreview() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(DURATION)

  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const onTime = () => setCurrentTime(a.currentTime)
    const onMeta = () => setDuration(a.duration || DURATION)
    const onEnd = () => { setPlaying(false); setCurrentTime(0) }
    a.addEventListener('timeupdate', onTime)
    a.addEventListener('loadedmetadata', onMeta)
    a.addEventListener('ended', onEnd)
    return () => {
      a.removeEventListener('timeupdate', onTime)
      a.removeEventListener('loadedmetadata', onMeta)
      a.removeEventListener('ended', onEnd)
    }
  }, [])

  const toggle = async () => {
    const a = audioRef.current
    if (!a) return
    if (playing) {
      a.pause()
      setPlaying(false)
    } else {
      try {
        await a.play()
        setPlaying(true)
      } catch {
        // autoplay blocked — UI stays paused
      }
    }
  }

  const skipBack = () => {
    const a = audioRef.current
    if (!a) return
    a.currentTime = 0
    setCurrentTime(0)
  }

  const skipForward = () => {
    const a = audioRef.current
    if (!a) return
    a.currentTime = duration
    a.pause()
    setPlaying(false)
    setCurrentTime(duration)
  }

  const toggleMute = () => {
    const a = audioRef.current
    if (!a) return
    a.muted = !muted
    setMuted(!muted)
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <div className="lp-preview">
      <audio ref={audioRef} src="/music/stats-cards.mp3" preload="metadata" />
      <div className="lp-preview-bar">
        <div className="lp-preview-dot" style={{ background: '#FF5F57' }} />
        <div className="lp-preview-dot" style={{ background: '#FEBC2E' }} />
        <div className="lp-preview-dot" style={{ background: '#28C840' }} />
        <div className="lp-preview-url">datatovideo.com · how-rare-are-you.xlsx</div>
      </div>
      <div className="lp-preview-body">
        {CARDS.map(({ stat, sub, lbl }) => (
          <div key={stat} className="lp-hex-card">
            <div className="lp-hex-stat">{stat}</div>
            <div className="lp-hex-sub">{sub}</div>
            <div className="lp-hex-label">{lbl}</div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ background: '#111', height: 3 }}>
        <div style={{ height: '100%', background: '#FF2020', width: `${progress}%`, transition: 'width 0.25s linear' }} />
      </div>

      <div className="lp-preview-footer">
        {/* Timecode */}
        <span className="lp-preview-tc">
          {fmt(currentTime)} / {fmt(duration)}&nbsp;
          {playing && <span className="lp-preview-rec">● REC</span>}
        </span>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Skip back */}
          <button onClick={skipBack} title="Restart" className="hp-btn" style={btnStyle}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <rect x="0" y="1" width="2" height="12" rx="1" />
              <path d="M13 2 L4 7 L13 12 Z" />
            </svg>
          </button>

          {/* Play / Pause */}
          <button onClick={toggle} title={playing ? 'Pause' : 'Play'} className="hp-btn" style={{ ...btnStyle, padding: '4px 8px' }}>
            {playing ? (
              <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                <rect x="0" y="0" width="4" height="14" rx="1" />
                <rect x="8" y="0" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                <path d="M0 0 L12 7 L0 14 Z" />
              </svg>
            )}
          </button>

          {/* Skip forward */}
          <button onClick={skipForward} title="Skip to end" className="hp-btn" style={btnStyle}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <path d="M1 2 L10 7 L1 12 Z" />
              <rect x="12" y="1" width="2" height="12" rx="1" />
            </svg>
          </button>

          {/* Mute */}
          <button onClick={toggleMute} title={muted ? 'Unmute' : 'Mute'} className="hp-btn" style={btnStyle}>
            {muted ? (
              <svg width="16" height="14" viewBox="0 0 16 14" fill="currentColor">
                <path d="M0 4 L0 10 L3 10 L7 14 L7 0 L3 4 Z" />
                <line x1="10" y1="4" x2="16" y2="10" stroke="currentColor" strokeWidth="1.5" />
                <line x1="16" y1="4" x2="10" y2="10" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            ) : (
              <svg width="16" height="14" viewBox="0 0 16 14" fill="currentColor">
                <path d="M0 4 L0 10 L3 10 L7 14 L7 0 L3 4 Z" />
                <path d="M10 2 Q14 7 10 12" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 0 Q17 7 12 14" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            )}
          </button>
        </div>

        <span className="lp-preview-spec">1920×1080 · 30fps · H.264</span>
      </div>
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#666',
  cursor: 'pointer',
  padding: '4px 6px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 4,
}

// Inject hover style once
if (typeof document !== 'undefined' && !document.getElementById('hp-btn-style')) {
  const s = document.createElement('style')
  s.id = 'hp-btn-style'
  s.textContent = '.hp-btn:hover { color: #FF2020 !important; }'
  document.head.appendChild(s)
}
