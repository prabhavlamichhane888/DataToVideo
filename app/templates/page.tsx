import React from 'react'
import Link from 'next/link'
import { TEMPLATES } from '@/app/lib/templates'

// TODO: add Better Auth session check here — redirect to /sign-in if not authenticated

const VIZ_STYLES = `
  /* Ranking bars */
  @keyframes bar-grow { from { width: 0; } to { width: var(--w); } }
  .rank-bar { animation: bar-grow 0.9s cubic-bezier(0.22,1,0.36,1) both; }
  .rank-bar:nth-child(1) { animation-delay: 0.1s; }
  .rank-bar:nth-child(2) { animation-delay: 0.2s; }
  .rank-bar:nth-child(3) { animation-delay: 0.3s; }
  .rank-bar:nth-child(4) { animation-delay: 0.4s; }
  .rank-bar:nth-child(5) { animation-delay: 0.5s; }

  /* Podium */
  @keyframes pod-rise { from { height: 0; } to { height: var(--h); } }
  .pod-block { animation: pod-rise 0.8s cubic-bezier(0.22,1,0.36,1) both; }
  .pod-block:nth-child(1) { animation-delay: 0.3s; }
  .pod-block:nth-child(2) { animation-delay: 0.1s; }
  .pod-block:nth-child(3) { animation-delay: 0.5s; }

  /* Comparison */
  @keyframes comp-grow { from { width: 0; } to { width: var(--w); } }
  .comp-bar { animation: comp-grow 0.9s cubic-bezier(0.22,1,0.36,1) both; }
  .comp-bar:nth-child(1) { animation-delay: 0.1s; }
  .comp-bar:nth-child(2) { animation-delay: 0.25s; }
  .comp-bar:nth-child(3) { animation-delay: 0.4s; }

  /* Race bars */
  @keyframes race-a { 0%{width:15%} 50%{width:72%} 100%{width:88%} }
  @keyframes race-b { 0%{width:60%} 50%{width:55%} 100%{width:74%} }
  @keyframes race-c { 0%{width:45%} 50%{width:68%} 100%{width:61%} }
  @keyframes race-d { 0%{width:30%} 50%{width:42%} 100%{width:50%} }
  .race-a { animation: race-a 4s ease-in-out infinite alternate; }
  .race-b { animation: race-b 4s 0.3s ease-in-out infinite alternate; }
  .race-c { animation: race-c 4s 0.6s ease-in-out infinite alternate; }
  .race-d { animation: race-d 4s 0.9s ease-in-out infinite alternate; }

  /* Timeline dots */
  @keyframes dot-pulse { 0%,100%{opacity:0.2;transform:scale(1)} 50%{opacity:1;transform:scale(1.5)} }
  .tl-dot:nth-child(1) { animation: dot-pulse 2s 0s infinite; }
  .tl-dot:nth-child(2) { animation: dot-pulse 2s 0.4s infinite; }
  .tl-dot:nth-child(3) { animation: dot-pulse 2s 0.8s infinite; }
  .tl-dot:nth-child(4) { animation: dot-pulse 2s 1.2s infinite; }
  .tl-dot:nth-child(5) { animation: dot-pulse 2s 1.6s infinite; }

  /* Card hover */
  .tmpl-card {
    transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
  }
  .tmpl-card:hover {
    transform: translateY(-3px);
  }
`

function RankingViz() {
  const bars = [
    { label: 'Apple', val: '3.4T', w: '88%' },
    { label: 'NVIDIA', val: '2.9T', w: '74%' },
    { label: 'Microsoft', val: '2.6T', w: '66%' },
    { label: 'Saudi Aramco', val: '1.8T', w: '46%' },
    { label: 'Alphabet', val: '1.7T', w: '42%' },
  ]
  return (
    <div style={{ padding: '20px 20px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {bars.map((b, i) => (
        <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px',
            color: i === 0 ? '#fbbf24' : '#4a607a', width: '14px', textAlign: 'right',
            flexShrink: 0,
          }}>
            {i + 1}
          </span>
          <div style={{
            flex: 1, height: '14px', background: '#0d1a26', position: 'relative', overflow: 'hidden',
          }}>
            <div
              className="rank-bar"
              style={{
                '--w': b.w,
                height: '100%',
                background: i === 0 ? 'linear-gradient(90deg, #00d4ff, #0088cc)' : '#1a3a52',
                position: 'absolute', left: 0, top: 0,
              } as React.CSSProperties}
            />
          </div>
          <span style={{
            fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px',
            color: '#4a607a', width: '28px', flexShrink: 0, textAlign: 'right',
          }}>
            {b.val}
          </span>
        </div>
      ))}
    </div>
  )
}

function LeaderboardViz() {
  const podiums = [
    { label: '2nd', score: '94.2', h: '54px', color: '#7a94b0' },
    { label: '1st', score: '98.7', h: '76px', color: '#fbbf24' },
    { label: '3rd', score: '87.1', h: '38px', color: '#cd7f32' },
  ]
  return (
    <div style={{ padding: '16px 24px 0', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '8px', height: '120px' }}>
      {podiums.map((p) => (
        <div key={p.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
          <span style={{
            fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px',
            color: p.color,
          }}>
            {p.score}
          </span>
          <div
            className="pod-block"
            style={{
              '--h': p.h,
              width: '40px', background: `${p.color}22`,
              border: `1px solid ${p.color}44`,
              display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
              paddingBottom: '4px',
            } as React.CSSProperties}
          >
            <span style={{
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: p.color,
              letterSpacing: '0.04em',
            }}>
              {p.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

function ComparisonViz() {
  const metrics = [
    { label: 'GDP', a: '75%', b: '52%' },
    { label: 'Pop.', a: '40%', b: '88%' },
    { label: 'HDI', a: '83%', b: '61%' },
  ]
  return (
    <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#a855f7' }}>USA</span>
        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a' }}>CHN</span>
      </div>
      {metrics.map((m) => (
        <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ flex: 1, height: '10px', background: '#0d1a26', display: 'flex', justifyContent: 'flex-end' }}>
            <div className="comp-bar" style={{ '--w': m.a, height: '100%', background: '#6d28d9', } as React.CSSProperties} />
          </div>
          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '8px', color: '#2a3a50', width: '22px', textAlign: 'center', flexShrink: 0 }}>
            {m.label}
          </span>
          <div style={{ flex: 1, height: '10px', background: '#0d1a26' }}>
            <div className="comp-bar" style={{ '--w': m.b, height: '100%', background: '#4a607a' } as React.CSSProperties} />
          </div>
        </div>
      ))}
    </div>
  )
}

function BarChartRaceViz() {
  const names = ['China', 'India', 'USA', 'Indonesia']
  const classes = ['race-a', 'race-b', 'race-c', 'race-d']
  const colors = ['#00e87a', '#00b85c', '#008a44', '#005c2e']
  return (
    <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
      <div style={{ textAlign: 'right', marginBottom: '2px' }}>
        <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a' }}>year: 2020</span>
      </div>
      {names.map((name, i) => (
        <div key={name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '9px', color: '#4a607a', width: '52px', flexShrink: 0 }}>
            {name}
          </span>
          <div style={{ flex: 1, height: '12px', background: '#0d1a26', position: 'relative', overflow: 'hidden' }}>
            <div
              className={classes[i]}
              style={{ height: '100%', background: colors[i], position: 'absolute', left: 0, top: 0 }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function TimelineViz() {
  const events = ['1990', '1998', '2007', '2015', '2024']
  return (
    <div style={{ padding: '28px 20px 20px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'stretch' }}>
      <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
        {/* line */}
        <div style={{ position: 'absolute', left: '8px', right: '8px', height: '1px', background: '#1a2638' }} />
        {/* dots */}
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', position: 'relative' }}>
          {events.map((yr) => (
            <div key={yr} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div
                className="tl-dot"
                style={{
                  width: '10px', height: '10px',
                  background: '#fbbf24', border: '2px solid #070b12',
                  borderRadius: '50%',
                }}
              />
              <span style={{
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: '8px', color: '#4a607a',
              }}>
                {yr}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--font-jetbrains), monospace',
        fontSize: '9px', color: '#2a3a50', letterSpacing: '0.04em',
        textAlign: 'center', marginTop: '4px',
      }}>
        Web 1.0 → Google → iPhone → Mobile → AI
      </div>
    </div>
  )
}

const VIZ_MAP: Record<string, React.ReactNode> = {
  ranking: <RankingViz />,
  leaderboard: <LeaderboardViz />,
  comparison: <ComparisonViz />,
  'bar-chart-race': <BarChartRaceViz />,
  timeline: <TimelineViz />,
}

export default function TemplatesPage() {
  return (
    <>
      <style>{VIZ_STYLES}</style>

      <main style={{
        background: '#070b12', minHeight: '100vh',
        fontFamily: 'var(--font-syne), sans-serif',
        color: '#c8d4e8',
      }}>
        {/* Nav */}
        <nav style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 48px', borderBottom: '1px solid #1a2638',
        }}>
          <Link href="/" style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '12px', color: '#00d4ff',
            letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none',
            display: 'flex', alignItems: 'center', gap: '3px',
          }}>
            DATA<span style={{ color: '#243248', margin: '0 1px' }}>▸</span>VIDEO
          </Link>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-jetbrains), monospace', fontSize: '10px', color: '#2a3a50', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              /templates
            </span>
            <Link href="/dashboard" style={{
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
              color: '#4a607a', textDecoration: 'none',
              border: '1px solid #1a2638', padding: '7px 16px',
              letterSpacing: '0.08em', textTransform: 'uppercase',
            }}>
              My Projects
            </Link>
          </div>
        </nav>

        {/* Header */}
        <div style={{ padding: '56px 48px 40px', borderBottom: '1px solid #1a2638' }}>
          <div style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '10px', color: '#00d4ff',
            letterSpacing: '0.2em', textTransform: 'uppercase',
            marginBottom: '16px',
          }}>
            [ select template ]
          </div>
          <h1 style={{
            fontFamily: 'var(--font-syne), sans-serif',
            fontSize: 'clamp(28px, 4vw, 48px)',
            fontWeight: 800, letterSpacing: '-0.02em',
            color: '#e8edf5', margin: 0, lineHeight: 1.1,
          }}>
            What data are you visualizing?
          </h1>
          <p style={{
            color: '#4a607a', fontSize: '15px', marginTop: '12px',
            maxWidth: '480px', lineHeight: 1.6,
          }}>
            Each template defines the spreadsheet schema and animation style.
            Download the template, fill your data, render.
          </p>
        </div>

        {/* Grid */}
        <div style={{
          padding: '40px 48px 80px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '1px',
          background: '#1a2638',
        }}>
          {TEMPLATES.map((t) => (
            <div
              key={t.slug}
              className="tmpl-card dtv-card-brackets"
              style={{
                '--bracket-color': t.accentColor,
                background: '#070b12',
                border: 'none',
                display: 'flex', flexDirection: 'column',
                cursor: 'default',
              } as React.CSSProperties}
            >
              {/* Viz preview */}
              <div style={{
                height: '140px',
                background: '#0a0f1a',
                borderBottom: '1px solid #1a2638',
                overflow: 'hidden',
                position: 'relative',
              }}>
                {/* accent top bar */}
                <div style={{
                  position: 'absolute', top: 0, left: 0, right: 0,
                  height: '2px', background: t.accentColor, opacity: 0.6,
                }} />
                {VIZ_MAP[t.slug]}
              </div>

              {/* Card body */}
              <div style={{ padding: '24px 24px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Template name + slug */}
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <h2 style={{
                    fontFamily: 'var(--font-syne), sans-serif',
                    fontSize: '20px', fontWeight: 700,
                    color: '#e8edf5', margin: 0, letterSpacing: '-0.01em',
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

                {/* Tagline */}
                <p style={{ color: '#4a607a', fontSize: '13px', margin: 0, lineHeight: 1.5 }}>
                  {t.tagline} — {t.description}
                </p>

                {/* Column schema */}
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

                {/* Example use cases */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {t.examples.map((ex) => (
                    <span key={ex} style={{
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: '9px', color: '#2a3a50',
                      letterSpacing: '0.06em',
                    }}>
                      {ex} ·
                    </span>
                  ))}
                </div>

                {/* CTA */}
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
