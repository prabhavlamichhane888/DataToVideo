import Link from 'next/link'

const TICKER_ITEMS = [
  'How Rare Are You?', 'Fun Human Body Facts', 'Population Percentages',
  'Weird Science Stats', 'Did You Know?', 'One in a Million',
  'Biology Superpowers', 'Rare Traits Revealed',
]

const TEMPLATE_PILLS = [
  { label: 'Stats Cards', color: '#e74c3c' },
]

export default function LandingPage() {
  return (
    <>
      <style>{`
        .hero-grid {
          background-image:
            linear-gradient(to right, var(--dtv-border) 1px, transparent 1px),
            linear-gradient(to bottom, var(--dtv-border) 1px, transparent 1px);
          background-size: 64px 64px;
          opacity: 0.22;
        }
        .hero-glow {
          background: radial-gradient(ellipse 900px 700px at 50% 38%, rgba(0,212,255,0.065) 0%, transparent 70%);
        }
        .fade-1 { animation: dtv-fade-up 0.65s ease both; }
        .fade-2 { animation: dtv-fade-up 0.65s 0.12s ease both; }
        .fade-3 { animation: dtv-fade-up 0.65s 0.24s ease both; }
        .fade-4 { animation: dtv-fade-up 0.65s 0.38s ease both; }
        .cursor-blink { animation: dtv-cursor 1.1s infinite; }
        .ticker-track { animation: dtv-ticker 30s linear infinite; }
        .ticker-track:hover { animation-play-state: paused; }
        .cta-main {
          background: var(--dtv-cyan); color: var(--dtv-bg);
          font-family: var(--font-syne), sans-serif;
          font-weight: 700; font-size: 15px; letter-spacing: 0.04em;
          padding: 14px 32px; text-decoration: none;
          display: inline-flex; align-items: center; gap: 10px;
          clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
          transition: filter 0.15s ease, transform 0.15s ease;
        }
        .cta-main:hover { filter: brightness(1.12); transform: translateY(-1px); }
        .stat-row { display: flex; gap: 0; justify-content: center; flex-wrap: wrap; }
        .stat-cell {
          display: flex; flex-direction: column; align-items: center; gap: 5px;
          padding: 24px 36px; border-left: 1px solid var(--dtv-border);
        }
        .stat-cell:first-child { border-left: none; }
        @media (max-width: 640px) {
          .stat-cell { padding: 20px 20px; border-left: none; border-top: 1px solid var(--dtv-border); }
          .stat-cell:first-child { border-top: none; }
        }
      `}</style>

      <main style={{
        background: 'var(--dtv-bg)', minHeight: '100vh',
        fontFamily: 'var(--font-syne), sans-serif',
        color: 'var(--dtv-text)', position: 'relative', overflow: 'hidden',
      }}>
        <div className="hero-grid" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
        <div className="hero-glow" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />

        {/* Nav */}
        <nav style={{
          position: 'relative', zIndex: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 48px', borderBottom: '1px solid var(--dtv-border)',
        }}>
          <div style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '12px', color: 'var(--dtv-cyan)',
            letterSpacing: '0.18em', textTransform: 'uppercase',
            display: 'flex', alignItems: 'center', gap: '3px',
          }}>
            DATA<span style={{ color: 'var(--dtv-border-2)', margin: '0 1px' }}>▸</span>VIDEO
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
            <Link href="/templates" style={{
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
              color: 'var(--dtv-muted)', textDecoration: 'none',
              letterSpacing: '0.1em', textTransform: 'uppercase',
            }}>
              Templates
            </Link>
            <Link href="/sign-in" style={{
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
              color: 'var(--dtv-muted)', textDecoration: 'none',
              letterSpacing: '0.1em', textTransform: 'uppercase',
              border: '1px solid var(--dtv-border)', padding: '7px 16px',
            }}>
              Sign in
            </Link>
          </div>
        </nav>

        {/* Hero */}
        <section style={{
          position: 'relative', zIndex: 10,
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          textAlign: 'center', padding: '108px 24px 72px',
        }}>
          <div className="fade-1" style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '10px', letterSpacing: '0.22em', textTransform: 'uppercase',
            color: 'var(--dtv-cyan)', marginBottom: '36px',
            display: 'flex', alignItems: 'center', gap: '14px',
          }}>
            <span style={{ display: 'inline-block', width: '28px', height: '1px', background: 'currentColor' }} />
            Remotion-powered motion graphics
            <span style={{ display: 'inline-block', width: '28px', height: '1px', background: 'currentColor' }} />
          </div>

          <h1 className="fade-2" style={{
            fontFamily: 'var(--font-syne), sans-serif',
            fontSize: 'clamp(36px, 6.2vw, 80px)',
            fontWeight: 800, lineHeight: 1.04,
            letterSpacing: '-0.025em',
            maxWidth: '960px', margin: 0, color: 'var(--dtv-text-bright)',
          }}>
            Turn spreadsheet data
            <br />
            <span style={{ color: 'var(--dtv-cyan)' }}>into animated videos</span>
            <span className="cursor-blink" style={{ color: 'var(--dtv-cyan)', marginLeft: '6px', fontWeight: 300 }}>▋</span>
          </h1>

          <p className="fade-3" style={{
            fontSize: '17px', fontWeight: 400, color: 'var(--dtv-muted)',
            maxWidth: '500px', margin: '28px 0 0', lineHeight: 1.65,
          }}>
            Pick a template, fill the sheet, get a publish-ready MP4.
            <br />
            <span style={{ color: 'var(--dtv-muted)' }}>No editing software. No AI.</span>
          </p>

          <div className="fade-3" style={{ marginTop: '48px', display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link href="/templates" className="cta-main">
              Choose a Template
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
            <span style={{
              fontFamily: 'var(--font-jetbrains), monospace',
              fontSize: '11px', color: 'var(--dtv-muted)', letterSpacing: '0.08em',
            }}>
              Stats Cards · MP4 export · Stripe-secured
            </span>
          </div>

          {/* Template pills */}
          <div className="fade-4" style={{
            marginTop: '60px', display: 'flex', gap: '8px',
            flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
          }}>
            <span style={{
              fontFamily: 'var(--font-jetbrains), monospace',
              fontSize: '10px', color: 'var(--dtv-muted)',
              letterSpacing: '0.12em', textTransform: 'uppercase', marginRight: '4px',
            }}>
              templates
            </span>
            {TEMPLATE_PILLS.map(({ label, color }) => (
              <span key={label} style={{
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: '10px', letterSpacing: '0.08em', textTransform: 'uppercase',
                padding: '5px 12px',
                border: `1px solid ${color}28`,
                color: color, background: `${color}09`,
              }}>
                {label}
              </span>
            ))}
          </div>
        </section>

        {/* Stats strip */}
        <div style={{ position: 'relative', zIndex: 10, borderTop: '1px solid var(--dtv-border)', borderBottom: '1px solid var(--dtv-border)' }}>
          <div className="stat-row">
            {[
              { num: 'up to 8', label: 'Stats per video' },
              { num: '<5 min', label: 'Render time' },
              { num: '1080p', label: 'Output quality' },
              { num: '16:9 / 9:16', label: 'Aspect ratios' },
            ].map(({ num, label }) => (
              <div key={label} className="stat-cell">
                <span style={{
                  fontFamily: 'var(--font-jetbrains), monospace',
                  fontSize: '20px', fontWeight: 600, color: 'var(--dtv-cyan)', letterSpacing: '-0.02em',
                }}>
                  {num}
                </span>
                <span style={{
                  fontFamily: 'var(--font-jetbrains), monospace',
                  fontSize: '10px', color: 'var(--dtv-muted)', letterSpacing: '0.12em', textTransform: 'uppercase',
                }}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Ticker */}
        <div style={{
          overflow: 'hidden', padding: '14px 0',
          background: '#050810', borderBottom: '1px solid #121c2a',
        }}>
          <div className="ticker-track" style={{
            display: 'flex', gap: '56px', whiteSpace: 'nowrap',
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '10px', color: 'var(--dtv-bg-deep)',
            letterSpacing: '0.12em', textTransform: 'uppercase',
          }}>
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#141e2a' }}>◆</span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}
