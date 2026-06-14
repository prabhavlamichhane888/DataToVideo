import React from 'react'
import Link from 'next/link'
import { TEMPLATES } from '@/app/lib/templates'

// TODO: add Better Auth session check here — redirect to /sign-in if not authenticated

const VIZ_STYLES = `
  @keyframes hex-pop {
    0% { transform: scale(0.6); opacity: 0; }
    70% { transform: scale(1.05); opacity: 1; }
    100% { transform: scale(1); opacity: 1; }
  }
  @keyframes info-slide {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .hex-1 { animation: hex-pop 0.5s 0.1s cubic-bezier(0.22,1,0.36,1) both; }
  .hex-2 { animation: hex-pop 0.5s 0.25s cubic-bezier(0.22,1,0.36,1) both; }
  .hex-3 { animation: hex-pop 0.5s 0.4s cubic-bezier(0.22,1,0.36,1) both; }
  .info-1 { animation: info-slide 0.4s 0.55s ease both; }
  .info-2 { animation: info-slide 0.4s 0.7s ease both; }
  .info-3 { animation: info-slide 0.4s 0.85s ease both; }

  .tmpl-card {
    transition: border-color 0.2s ease, transform 0.2s ease;
  }
  .tmpl-card:hover {
    transform: translateY(-3px);
  }
`

// Points for pointy-top hexagon: r=22, center=(26,26)
const HEX_POINTS = '45,15 45,37 26,48 7,37 7,15 26,4'

function StatsCardsViz() {
  const cards = [
    { stat: '1%', label: 'left-handed', animClass: 'hex-1', infoClass: 'info-1' },
    { stat: '18%', label: 'blue eyes', animClass: 'hex-2', infoClass: 'info-2' },
    { stat: '4%', label: 'twins', animClass: 'hex-3', infoClass: 'info-3' },
  ]

  return (
    <div style={{
      padding: '16px 20px',
      display: 'flex',
      gap: '0',
      height: '100%',
      background: '#050505',
    }}>
      {cards.map(({ stat, label, animClass, infoClass }, i) => (
        <div key={i} style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderRight: i < cards.length - 1 ? '1px solid rgba(255,255,255,0.07)' : 'none',
        }}>
          {/* Hex section */}
          <div style={{
            flex: '0 0 68px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(180deg, #141414 0%, #080808 100%)',
          }}>
            <div className={animClass} style={{ position: 'relative', width: 52, height: 52 }}>
              <svg width="52" height="52" viewBox="0 0 52 52" style={{ position: 'absolute', top: 0, left: 0 }}>
                <defs>
                  <linearGradient id={`vg-${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#e8755a" />
                    <stop offset="100%" stopColor="#e74c3c" />
                  </linearGradient>
                  <filter id={`vs-${i}`}>
                    <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#000" floodOpacity="0.6" />
                  </filter>
                </defs>
                <polygon points={HEX_POINTS} fill={`url(#vg-${i})`} filter={`url(#vs-${i})`} stroke="#e8755a" strokeWidth="1" />
              </svg>
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
              }}>
                <span style={{ color: '#fff', fontSize: 13, fontWeight: 900, lineHeight: 1 }}>{stat}</span>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 5, fontWeight: 500, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</span>
              </div>
            </div>
          </div>

          {/* Accent line */}
          <div style={{ height: 2, background: 'linear-gradient(90deg, transparent, #e74c3c, #e8755a, transparent)', flexShrink: 0 }} />

          {/* Info section */}
          <div className={infoClass} style={{
            flex: 1,
            background: 'linear-gradient(180deg, #111 0%, #0a0a0a 100%)',
            padding: '7px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}>
            <div style={{ fontSize: 9, fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
              {label === 'left-handed' ? 'Left-Handed' : label === 'blue eyes' ? 'Blue Eyes' : 'Born a Twin'}
            </div>
            <div style={{ fontSize: 7, color: 'rgba(255,255,255,0.5)', lineHeight: 1.4 }}>
              {label === 'left-handed' ? 'Global population' : label === 'blue eyes' ? 'Eye color rarity' : 'Multiple births'}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

const VIZ_MAP: Record<string, React.ReactNode> = {
  'stats-cards': <StatsCardsViz />,
}

export default function TemplatesPage() {
  return (
    <>
      <style>{VIZ_STYLES}</style>

      <main style={{
        background: 'var(--dtv-bg)', minHeight: '100vh',
        fontFamily: 'var(--font-syne), sans-serif',
        color: 'var(--dtv-text)',
      }}>
        {/* Nav */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 48px', borderBottom: '1px solid var(--dtv-border)',
        }}>
          <Link href="/" style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '12px', color: 'var(--dtv-cyan)',
            letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none',
            display: 'flex', alignItems: 'center', gap: '3px',
          }}>
            DATA<span style={{ color: 'var(--dtv-border-2)', margin: '0 1px' }}>▸</span>VIDEO
          </Link>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: 'var(--dtv-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              /templates
            </span>
            <Link href="/dashboard" style={{
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
              color: 'var(--dtv-muted)', textDecoration: 'none',
              border: '1px solid var(--dtv-border)', padding: '7px 16px',
              letterSpacing: '0.08em', textTransform: 'uppercase',
            }}>
              My Projects
            </Link>
          </div>
        </nav>

        {/* Header */}
        <div style={{ padding: '56px 48px 40px', borderBottom: '1px solid var(--dtv-border)' }}>
          <div style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '10px', color: 'var(--dtv-cyan)',
            letterSpacing: '0.2em', textTransform: 'uppercase',
            marginBottom: '16px',
          }}>
            [ select template ]
          </div>
          <h1 style={{
            fontFamily: 'var(--font-syne), sans-serif',
            fontSize: 'clamp(28px, 4vw, 48px)',
            fontWeight: 800, letterSpacing: '-0.02em',
            color: 'var(--dtv-text-bright)', margin: 0, lineHeight: 1.1,
          }}>
            What data are you visualizing?
          </h1>
          <p style={{
            color: 'var(--dtv-muted)', fontSize: '15px', marginTop: '12px',
            maxWidth: '480px', lineHeight: 1.6,
          }}>
            Download the template, fill your data, render.
          </p>
        </div>

        {/* Grid */}
        <div style={{
          padding: '40px 48px 80px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '1px',
          background: 'var(--dtv-border)',
        }}>
          {TEMPLATES.map((t) => (
            <div
              key={t.slug}
              className="tmpl-card dtv-card-brackets"
              style={{
                '--bracket-color': t.accentColor,
                background: 'var(--dtv-bg)',
                border: 'none',
                display: 'flex', flexDirection: 'column',
                cursor: 'default',
              } as React.CSSProperties}
            >
              {/* Viz preview */}
              <div style={{
                height: '140px',
                background: 'var(--dtv-bg-darker)',
                borderBottom: '1px solid var(--dtv-border)',
                overflow: 'hidden',
                position: 'relative',
              }}>
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0,
                  height: '2px', background: t.accentColor, opacity: 0.6,
                }} />
                {VIZ_MAP[t.slug]}
              </div>

              {/* Card body */}
              <div style={{ padding: '24px 24px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <h2 style={{
                    fontFamily: 'var(--font-syne), sans-serif',
                    fontSize: '20px', fontWeight: 700,
                    color: 'var(--dtv-text-bright)', margin: 0, letterSpacing: '-0.01em',
                  }}>
                    {t.name}
                  </h2>
                  <span style={{
                    fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: '9px', color: t.accentColor,
                    letterSpacing: '0.1em', textTransform: 'uppercase',
                    opacity: 0.6,
                  }}>
                    {t.slug}
                  </span>
                </div>

                <p style={{ color: 'var(--dtv-muted)', fontSize: '13px', margin: 0, lineHeight: 1.5 }}>
                  {t.tagline} — {t.description}
                </p>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {t.columns.map((col) => (
                    <span key={col} style={{
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: '9px', letterSpacing: '0.06em',
                      padding: '3px 8px',
                      background: `${t.accentColor}0d`,
                      border: `1px solid ${t.accentColor}22`,
                      color: t.accentColor, opacity: 0.85,
                    }}>
                      {col}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {t.examples.map((ex) => (
                    <span key={ex} style={{
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: '9px', color: 'var(--dtv-muted)',
                      letterSpacing: '0.06em',
                    }}>
                      {ex} ·
                    </span>
                  ))}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
                  <Link
                    href={`/new/${t.slug}`}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '8px',
                      fontFamily: 'var(--font-syne), sans-serif',
                      fontWeight: 600, fontSize: '13px',
                      color: t.accentColor, textDecoration: 'none',
                      letterSpacing: '0.03em',
                      padding: '10px 18px',
                      border: `1px solid ${t.accentColor}30`,
                      background: `${t.accentColor}08`,
                      transition: 'background 0.15s, border-color 0.15s',
                    }}
                  >
                    Use {t.name} Template
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7h9M8 3.5l3.5 3.5L8 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </>
  )
}
