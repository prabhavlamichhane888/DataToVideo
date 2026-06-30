import React from 'react'
import Link from 'next/link'
import { TEMPLATES } from '@/app/lib/templates'
import UserMenu from '@/app/components/UserMenu'
import { requirePaidAccess } from '@/app/lib/session'
import { prisma } from '@/app/lib/db'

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
    transition: box-shadow 0.2s ease, transform 0.2s ease;
  }
  .tmpl-card:hover {
    transform: translateY(-3px);
    box-shadow: 0 8px 32px rgba(0,0,0,0.1);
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

export default async function TemplatesPage() {
  const session = await requirePaidAccess()
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { renderCredits: true },
  })

  return (
    <>
      <style>{VIZ_STYLES + `
        .tmpl-nav { padding: 0 32px; }
        .tmpl-header { padding: 56px 48px 40px; border-bottom: 1px solid #EBEBEB; }
        .tmpl-grid { padding: 40px 48px 80px; display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; }
        @media (max-width: 768px) {
          .tmpl-nav { padding: 0 20px; }
          .tmpl-header { padding: 36px 24px 28px; }
          .tmpl-grid { padding: 24px 24px 60px; gap: 16px; }
        }
        @media (max-width: 640px) {
          .tmpl-nav { padding: 0 16px; }
          .tmpl-header { padding: 28px 16px 22px; }
          .tmpl-grid { padding: 20px 16px 48px; grid-template-columns: 1fr; gap: 14px; }
        }
        @media (max-width: 400px) {
          .tmpl-header { padding: 22px 14px 18px; }
          .tmpl-grid { padding: 16px 14px 40px; }
        }
      `}</style>

      <main style={{
        background: '#fff', minHeight: '100vh',
        fontFamily: 'var(--font-jakarta), sans-serif',
        color: '#111',
      }}>
        {/* Nav */}
        <nav className="tmpl-nav" style={{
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
          <UserMenu
            name={session.user.name ?? null}
            email={session.user.email}
            image={session.user.image ?? null}
            renderCredits={dbUser?.renderCredits ?? 0}
          />
        </nav>

        {/* Header */}
        <div className="tmpl-header">
          <div style={{
            fontSize: '11px', fontWeight: 700, color: '#FF2020',
            letterSpacing: '0.12em', textTransform: 'uppercase',
            marginBottom: '12px',
          }}>
            Select Template
          </div>
          <h1 style={{
            fontSize: 'clamp(28px, 4vw, 48px)',
            fontWeight: 800, letterSpacing: '-0.03em',
            color: '#0A0A0A', margin: 0, lineHeight: 1.1,
          }}>
            What data are you visualizing?
          </h1>
          <p style={{
            color: '#555', fontSize: '16px', marginTop: '12px',
            maxWidth: '480px', lineHeight: 1.65,
          }}>
            Download the template, fill your data, render.
          </p>
        </div>

        {/* Grid */}
        <div className="tmpl-grid">
          {TEMPLATES.map((t) => (
            <div
              key={t.slug}
              className="tmpl-card"
              style={{
                background: '#fff',
                border: '1px solid #EBEBEB',
                borderRadius: '12px',
                overflow: 'hidden',
                display: 'flex', flexDirection: 'column',
                cursor: 'default',
                transition: 'box-shadow 0.2s, transform 0.2s',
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
              <div style={{ padding: '24px', borderTop: '1px solid #EBEBEB', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <div style={{
                    display: 'inline-block', padding: '3px 10px',
                    background: '#FFF2F2', border: '1px solid #FFCACA',
                    color: '#FF2020', fontSize: '11px', fontWeight: 700,
                    letterSpacing: '0.06em', textTransform: 'uppercase',
                    borderRadius: '4px', marginBottom: '10px',
                  }}>
                    {t.slug}
                  </div>
                  <h2 style={{
                    fontSize: '20px', fontWeight: 800,
                    color: '#111', margin: 0, letterSpacing: '-0.03em',
                  }}>
                    {t.name}
                  </h2>
                </div>

                <p style={{ color: '#666', fontSize: '14px', margin: 0, lineHeight: 1.6 }}>
                  {t.tagline}. {t.description}
                </p>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {t.columns.map((col) => (
                    <span key={col} style={{
                      fontSize: '11px', letterSpacing: '0.04em',
                      padding: '3px 8px',
                      background: '#F7F7F7',
                      border: '1px solid #EBEBEB',
                      color: '#555', borderRadius: '4px',
                    }}>
                      {col}
                    </span>
                  ))}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
                  <Link
                    href={`/new/${t.slug}`}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '8px',
                      fontWeight: 700, fontSize: '14px',
                      color: '#FF2020', textDecoration: 'none',
                    }}
                  >
                    Use {t.name} Template →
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
