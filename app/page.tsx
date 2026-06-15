import Link from 'next/link'

const FEATURES = [
  '1080p HD MP4 output',
  '16:9 or 9:16 aspect ratio',
  'Count-up number animations',
  'Dark, light, or neon theme',
  'No watermark on export',
  'Instant download after render',
  'Renders in under 5 minutes',
  'Commercial use included',
  'Stripe-secured payment',
  'Cloud rendering — no installs',
]

const FAQS = [
  { q: 'What file format do I need?', a: 'We use .xlsx (Excel) files only. Each template comes with a downloadable starter spreadsheet — fill in your data and upload.' },
  { q: 'How long does rendering take?', a: 'Most videos render in under 5 minutes. We use Remotion Lambda — parallel cloud rendering that scales automatically with video length.' },
  { q: 'Can I use the video commercially?', a: 'Yes. Once you pay and download, the MP4 is yours. YouTube, Instagram, client decks, TV — no restrictions.' },
  { q: 'What happens if the render fails?', a: 'If a render fails you are not charged. Status shows FAILED and you can re-submit after fixing your data.' },
  { q: 'Is there a subscription?', a: 'No subscriptions. Pay once per render. Each project is a one-time $5 Stripe payment — no monthly fees.' },
  { q: 'What aspect ratios are supported?', a: 'Both 16:9 (1920×1080, landscape) and 9:16 (1080×1920, portrait). Choose when you configure your project.' },
  { q: 'Do I need any software installed?', a: 'Nothing. The entire tool is browser-based. Upload your spreadsheet, configure, pay, and download your MP4.' },
]

const PAIN_POINTS = [
  { x: '✗', text: 'You hire a motion designer — $500–$2,000 per video, week-long wait, revisions cost extra' },
  { x: '✗', text: 'You try After Effects — 40-hour learning curve, still looks generic, local render takes forever' },
  { x: '✗', text: 'You screen-record a template — blurry output, no real animations, immediately looks low-effort' },
  { x: '✗', text: 'You find a "free" online tool — 720p cap, watermark on export, you animate every stat by hand' },
]

export default function LandingPage() {
  return (
    <div className="lp">
      <style>{`
        /* ─── Reset & Base ─── */
        .lp {
          background: #fff;
          color: #111;
          font-family: var(--font-jakarta, 'Plus Jakarta Sans', system-ui, sans-serif);
          min-height: 100vh;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }
        .lp *, .lp *::before, .lp *::after { box-sizing: border-box; margin: 0; padding: 0; }
        a { text-decoration: none; }

        /* ─── Layout ─── */
        .lp-wrap {
          max-width: 700px;
          margin: 0 auto;
          padding: 0 24px;
        }
        .lp-wrap-md {
          max-width: 860px;
          margin: 0 auto;
          padding: 0 24px;
        }
        .lp-section {
          padding: 72px 0;
        }
        .lp-section-gray {
          padding: 72px 0;
          background: #F7F7F7;
        }
        .lp-section-red {
          padding: 72px 0;
          background: #FF2020;
        }
        .lp-divider {
          border: none;
          border-top: 1px solid #EBEBEB;
          margin: 0;
        }

        /* ─── Nav ─── */
        .lp-nav {
          position: sticky;
          top: 0;
          z-index: 100;
          background: #fff;
          border-bottom: 1px solid #EBEBEB;
          padding: 0 32px;
          height: 56px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .lp-logo {
          font-weight: 800;
          font-size: 16px;
          color: #111;
          letter-spacing: -0.03em;
        }
        .lp-logo span { color: #FF2020; }
        .lp-nav-links {
          display: flex;
          align-items: center;
          gap: 28px;
          list-style: none;
        }
        .lp-nav-link {
          font-size: 13.5px;
          font-weight: 500;
          color: #555;
          transition: color 0.15s;
        }
        .lp-nav-link:hover { color: #111; }
        .lp-nav-cta {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 18px;
          background: #FF2020;
          color: #fff;
          font-size: 13.5px;
          font-weight: 700;
          border-radius: 6px;
          transition: background 0.15s;
        }
        .lp-nav-cta:hover { background: #D91A1A; }
        .lp-nav-signin {
          font-size: 13.5px;
          font-weight: 500;
          color: #555;
          transition: color 0.15s;
        }
        .lp-nav-signin:hover { color: #111; }

        /* ─── Hero ─── */
        .lp-hero {
          padding: 80px 0 64px;
          text-align: center;
        }
        .lp-badge {
          display: inline-block;
          padding: 5px 14px;
          background: #FFF2F2;
          border: 1px solid #FFCACA;
          border-radius: 100px;
          font-size: 12px;
          font-weight: 700;
          color: #FF2020;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          margin-bottom: 24px;
        }
        .lp-h1 {
          font-size: clamp(34px, 5.5vw, 52px);
          font-weight: 800;
          line-height: 1.12;
          letter-spacing: -0.03em;
          color: #0A0A0A;
          margin-bottom: 20px;
        }
        .lp-h1 em {
          font-style: normal;
          color: #FF2020;
        }
        .lp-hero-sub {
          font-size: 17px;
          line-height: 1.65;
          color: #555;
          max-width: 540px;
          margin: 0 auto 36px;
        }
        .lp-cta-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 16px 36px;
          background: #FF2020;
          color: #fff;
          font-size: 16px;
          font-weight: 700;
          border-radius: 8px;
          letter-spacing: -0.01em;
          transition: all 0.15s;
          box-shadow: 0 4px 16px rgba(255,32,32,0.28);
        }
        .lp-cta-primary:hover { background: #D91A1A; transform: translateY(-1px); box-shadow: 0 6px 24px rgba(255,32,32,0.36); }
        .lp-hero-trust {
          margin-top: 16px;
          font-size: 12.5px;
          color: #999;
          letter-spacing: 0.02em;
        }
        .lp-hero-trust span { margin: 0 8px; }

        /* ─── Product Preview ─── */
        .lp-preview {
          margin-top: 56px;
          border: 1px solid #EBEBEB;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 8px 40px rgba(0,0,0,0.08);
        }
        .lp-preview-bar {
          background: #F0F0F0;
          padding: 10px 16px;
          display: flex;
          align-items: center;
          gap: 6px;
          border-bottom: 1px solid #EBEBEB;
        }
        .lp-preview-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }
        .lp-preview-url {
          flex: 1;
          text-align: center;
          font-size: 11px;
          color: #999;
          font-family: monospace;
        }
        .lp-preview-body {
          background: #111;
          padding: 40px 32px;
          display: flex;
          justify-content: center;
          gap: 16px;
          flex-wrap: wrap;
        }
        .lp-hex-card {
          background: #1A1A1A;
          border: 1px solid #2A2A2A;
          border-radius: 10px;
          padding: 20px 24px;
          text-align: center;
          min-width: 140px;
          flex: 1;
          max-width: 180px;
        }
        .lp-hex-stat {
          font-size: 28px;
          font-weight: 800;
          color: #FF2020;
          letter-spacing: -0.02em;
          line-height: 1;
          margin-bottom: 4px;
        }
        .lp-hex-sub {
          font-size: 9px;
          font-weight: 600;
          color: #666;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 8px;
        }
        .lp-hex-label {
          font-size: 12px;
          font-weight: 600;
          color: #CCC;
        }
        .lp-preview-footer {
          background: #0A0A0A;
          padding: 8px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid #222;
        }
        .lp-preview-tc { font-size: 10px; color: #555; font-family: monospace; }
        .lp-preview-spec { font-size: 10px; color: #444; font-family: monospace; }
        .lp-preview-rec { color: #FF2020; }

        /* ─── Section headings ─── */
        .lp-eyebrow {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #FF2020;
          margin-bottom: 12px;
        }
        .lp-h2 {
          font-size: clamp(26px, 3.5vw, 36px);
          font-weight: 800;
          line-height: 1.18;
          letter-spacing: -0.03em;
          color: #0A0A0A;
          margin-bottom: 16px;
        }
        .lp-lead {
          font-size: 16px;
          line-height: 1.65;
          color: #555;
          margin-bottom: 0;
        }

        /* ─── Pain points ─── */
        .lp-pain-list {
          list-style: none;
          margin-top: 36px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .lp-pain-item {
          display: flex;
          gap: 14px;
          align-items: flex-start;
          padding: 16px 20px;
          background: #fff;
          border: 1px solid #EBEBEB;
          border-left: 3px solid #FF2020;
          border-radius: 8px;
          font-size: 14.5px;
          color: #333;
          line-height: 1.5;
        }
        .lp-pain-x {
          font-size: 16px;
          color: #FF2020;
          font-weight: 700;
          flex-shrink: 0;
          margin-top: 1px;
        }
        .lp-solution-bridge {
          margin-top: 36px;
          padding: 24px;
          background: #fff;
          border: 2px solid #FF2020;
          border-radius: 10px;
          text-align: center;
        }
        .lp-solution-bridge p {
          font-size: 16px;
          font-weight: 600;
          color: #111;
          line-height: 1.5;
        }
        .lp-solution-bridge strong { color: #FF2020; }

        /* ─── Steps ─── */
        .lp-steps {
          margin-top: 48px;
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .lp-step {
          display: flex;
          gap: 24px;
          align-items: flex-start;
          padding: 28px 0;
          border-bottom: 1px solid #EBEBEB;
        }
        .lp-step:last-child { border-bottom: none; }
        .lp-step-num {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: #FF2020;
          color: #fff;
          font-size: 16px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          letter-spacing: -0.02em;
        }
        .lp-step-body {}
        .lp-step-title {
          font-size: 17px;
          font-weight: 700;
          color: #111;
          margin-bottom: 6px;
          letter-spacing: -0.02em;
        }
        .lp-step-desc {
          font-size: 14.5px;
          color: #666;
          line-height: 1.6;
        }

        /* ─── Template card ─── */
        .lp-tcard {
          margin-top: 40px;
          border: 1px solid #EBEBEB;
          border-radius: 12px;
          overflow: hidden;
          display: block;
          transition: box-shadow 0.2s, transform 0.2s;
        }
        .lp-tcard:hover { box-shadow: 0 8px 32px rgba(0,0,0,0.1); transform: translateY(-2px); }
        .lp-tcard-vis {
          background: #111;
          padding: 32px;
          display: flex;
          justify-content: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .lp-tcard-body {
          padding: 24px;
          border-top: 1px solid #EBEBEB;
        }
        .lp-tcard-tag {
          display: inline-block;
          padding: 3px 10px;
          background: #FFF2F2;
          border: 1px solid #FFCACA;
          color: #FF2020;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          border-radius: 4px;
          margin-bottom: 10px;
        }
        .lp-tcard-name {
          font-size: 20px;
          font-weight: 800;
          color: #111;
          letter-spacing: -0.03em;
          margin-bottom: 8px;
        }
        .lp-tcard-desc {
          font-size: 14px;
          color: #666;
          line-height: 1.6;
          margin-bottom: 16px;
        }
        .lp-tcard-cta {
          font-size: 14px;
          font-weight: 700;
          color: #FF2020;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        /* ─── Features ─── */
        .lp-features-grid {
          margin-top: 40px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px 24px;
        }
        .lp-feature-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14.5px;
          color: #333;
          font-weight: 500;
        }
        .lp-feature-check {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #FF2020;
          color: #fff;
          font-size: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* ─── Pricing ─── */
        .lp-pricing-card {
          margin-top: 48px;
          border: 2px solid #EBEBEB;
          border-radius: 16px;
          overflow: hidden;
          max-width: 480px;
          margin-left: auto;
          margin-right: auto;
        }
        .lp-pricing-top {
          padding: 40px 40px 32px;
          border-bottom: 1px solid #EBEBEB;
        }
        .lp-pricing-pill {
          display: inline-block;
          padding: 4px 12px;
          background: #FFF2F2;
          border: 1px solid #FFCACA;
          color: #FF2020;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          border-radius: 100px;
          margin-bottom: 20px;
        }
        .lp-pricing-price {
          display: flex;
          align-items: flex-start;
          gap: 4px;
          margin-bottom: 8px;
        }
        .lp-pricing-currency {
          font-size: 22px;
          font-weight: 800;
          color: #111;
          margin-top: 8px;
          letter-spacing: -0.02em;
        }
        .lp-pricing-amount {
          font-size: 72px;
          font-weight: 800;
          line-height: 1;
          color: #FF2020;
          letter-spacing: -0.04em;
        }
        .lp-pricing-per {
          font-size: 12px;
          font-weight: 600;
          color: #999;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          align-self: flex-end;
          padding-bottom: 10px;
        }
        .lp-pricing-sub {
          font-size: 14px;
          color: #666;
          line-height: 1.6;
          margin-top: 8px;
        }
        .lp-pricing-features {
          padding: 28px 40px;
          border-bottom: 1px solid #EBEBEB;
          list-style: none;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .lp-pricing-feat {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #444;
          font-weight: 500;
        }
        .lp-pricing-feat-check {
          color: #FF2020;
          font-weight: 700;
          font-size: 13px;
          flex-shrink: 0;
        }
        .lp-pricing-footer {
          padding: 28px 40px;
        }
        .lp-pricing-btn {
          display: block;
          width: 100%;
          text-align: center;
          padding: 16px;
          background: #FF2020;
          color: #fff;
          font-size: 15px;
          font-weight: 700;
          border-radius: 8px;
          letter-spacing: -0.01em;
          transition: all 0.15s;
          box-shadow: 0 4px 16px rgba(255,32,32,0.24);
        }
        .lp-pricing-btn:hover { background: #D91A1A; transform: translateY(-1px); }
        .lp-pricing-note {
          text-align: center;
          font-size: 12px;
          color: #999;
          margin-top: 14px;
          letter-spacing: 0.02em;
        }

        /* ─── FAQ ─── */
        .lp-faq-list {
          margin-top: 40px;
        }
        .lp-faq-item {
          border-bottom: 1px solid #EBEBEB;
        }
        .lp-faq-item:first-child { border-top: 1px solid #EBEBEB; }
        .lp-faq-q {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 20px 0;
          cursor: pointer;
          list-style: none;
          gap: 24px;
        }
        .lp-faq-q::-webkit-details-marker { display: none; }
        .lp-faq-q-text {
          font-size: 15px;
          font-weight: 600;
          color: #111;
          line-height: 1.4;
        }
        .lp-faq-icon {
          font-size: 20px;
          color: #999;
          flex-shrink: 0;
          font-weight: 300;
          transition: all 0.2s;
          margin-top: 1px;
        }
        details[open] .lp-faq-icon { color: #FF2020; transform: rotate(45deg); }
        .lp-faq-a {
          padding: 0 0 20px;
          font-size: 14px;
          color: #666;
          line-height: 1.72;
          max-width: 560px;
        }

        /* ─── Final CTA ─── */
        .lp-cta-banner {
          padding: 72px 24px;
          text-align: center;
        }
        .lp-cta-banner h2 {
          font-size: clamp(28px, 4vw, 42px);
          font-weight: 800;
          color: #fff;
          letter-spacing: -0.03em;
          line-height: 1.15;
          margin-bottom: 16px;
        }
        .lp-cta-banner p {
          font-size: 16px;
          color: rgba(255,255,255,0.75);
          margin-bottom: 36px;
          line-height: 1.6;
        }
        .lp-cta-banner-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 16px 40px;
          background: #fff;
          color: #FF2020;
          font-size: 16px;
          font-weight: 800;
          border-radius: 8px;
          letter-spacing: -0.02em;
          transition: all 0.15s;
        }
        .lp-cta-banner-btn:hover { background: #FFF2F2; transform: translateY(-1px); }

        /* ─── Footer ─── */
        .lp-footer {
          padding: 28px 32px;
          border-top: 1px solid #EBEBEB;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          background: #fff;
        }
        .lp-footer-logo {
          font-size: 13px;
          font-weight: 700;
          color: #999;
          letter-spacing: -0.01em;
        }
        .lp-footer-logo span { color: #FF2020; }
        .lp-footer-links {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;
        }
        .lp-footer-link {
          font-size: 12.5px;
          color: #999;
          transition: color 0.15s;
        }
        .lp-footer-link:hover { color: #555; }
        .lp-footer-copy {
          font-size: 12px;
          color: #BBB;
        }

        /* ─── Responsive ─── */
        @media (max-width: 640px) {
          .lp-nav-links { display: none; }
          .lp-features-grid { grid-template-columns: 1fr; }
          .lp-pricing-features { grid-template-columns: 1fr; }
          .lp-preview-body { padding: 24px 16px; gap: 8px; }
          .lp-hex-card { min-width: 100px; padding: 14px 12px; }
        }
      `}</style>

      {/* ── Nav ── */}
      <nav className="lp-nav">
        <Link href="/" className="lp-logo">
          Data<span>To</span>Video
        </Link>
        <ul className="lp-nav-links">
          <li><Link href="#how-it-works" className="lp-nav-link">How it works</Link></li>
          <li><Link href="#pricing" className="lp-nav-link">Pricing</Link></li>
          <li><Link href="#faq" className="lp-nav-link">FAQ</Link></li>
          <li><Link href="/sign-in" className="lp-nav-signin">Sign in</Link></li>
        </ul>
        <Link href="/templates" className="lp-nav-cta">
          Make a video →
        </Link>
      </nav>

      {/* ── Hero ── */}
      <div className="lp-hero">
        <div className="lp-wrap">
          <div className="lp-badge">⚡ Online Comparison Video Maker</div>
          <h1 className="lp-h1">
            Turn Your Stats Into a<br />
            <em>Viral Comparison Video</em><br />
            — In Minutes
          </h1>
          <p className="lp-hero-sub">
            Upload a spreadsheet. Pick a template. Pay $5.<br />
            Get a 1080p animated comparison video ready to publish on YouTube, Shorts, or Reels.
          </p>
          <Link href="/templates" className="lp-cta-primary">
            Make My Comparison Video →
          </Link>
          <p className="lp-hero-trust">
            No subscription<span>·</span>No watermark<span>·</span>No editing software<span>·</span>$5 per video
          </p>

          {/* Product preview mockup */}
          <div className="lp-preview">
            <div className="lp-preview-bar">
              <div className="lp-preview-dot" style={{ background: '#FF5F57' }} />
              <div className="lp-preview-dot" style={{ background: '#FEBC2E' }} />
              <div className="lp-preview-dot" style={{ background: '#28C840' }} />
              <div className="lp-preview-url">datatovideo.com · how-rare-are-you.xlsx</div>
            </div>
            <div className="lp-preview-body">
              {[
                { stat: '99.9%', sub: 'OF PEOPLE', lbl: 'Ultra Rare' },
                { stat: '37.2T', sub: 'CELLS IN YOU', lbl: 'Complexity' },
                { stat: '1 in 100', sub: 'WORLDWIDE', lbl: 'Very Rare' },
                { stat: '7.04B', sub: 'HEARTBEATS', lbl: 'Lifetime' },
              ].map(({ stat, sub, lbl }) => (
                <div key={stat} className="lp-hex-card">
                  <div className="lp-hex-stat">{stat}</div>
                  <div className="lp-hex-sub">{sub}</div>
                  <div className="lp-hex-label">{lbl}</div>
                </div>
              ))}
            </div>
            <div className="lp-preview-footer">
              <span className="lp-preview-tc">00:00:14 / 00:00:28 &nbsp;<span className="lp-preview-rec">● REC</span></span>
              <span className="lp-preview-spec">1920×1080 · 30fps · H.264</span>
            </div>
          </div>
        </div>
      </div>

      <hr className="lp-divider" />

      {/* ── Pain Points ── */}
      <div className="lp-section-gray">
        <div className="lp-wrap">
          <div className="lp-eyebrow">The problem</div>
          <h2 className="lp-h2">You have the stats.<br />Making the video is the pain.</h2>
          <p className="lp-lead">Creators who want to make comparison videos hit the same walls:</p>
          <ul className="lp-pain-list">
            {PAIN_POINTS.map(({ x, text }) => (
              <li key={text} className="lp-pain-item">
                <span className="lp-pain-x">{x}</span>
                {text}
              </li>
            ))}
          </ul>
          <div className="lp-solution-bridge">
            <p>
              Now you upload a spreadsheet and get a <strong>1080p animated comparison video in minutes</strong> — no designer, no software, no watermark.
            </p>
          </div>
        </div>
      </div>

      <hr className="lp-divider" />

      {/* ── How it works ── */}
      <div id="how-it-works" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-eyebrow">Process</div>
          <h2 className="lp-h2">Three steps.<br />One comparison video.</h2>
          <p className="lp-lead">No timeline scrubbing. No render farms. Data in, video out.</p>
          <div className="lp-steps">
            {[
              {
                n: '1',
                title: 'Fill the spreadsheet',
                desc: 'Download the starter .xlsx for your template. Fill in your stats — names, values, percentages — whatever your comparison needs.',
              },
              {
                n: '2',
                title: 'Configure your video',
                desc: 'Upload your sheet, choose a theme (dark, light, or neon), and pick aspect ratio — landscape for YouTube, portrait for Shorts.',
              },
              {
                n: '3',
                title: 'Pay $5, download MP4',
                desc: 'One $5 Stripe payment kicks off a cloud render. Your 1080p MP4 is ready in under 5 minutes. Download and publish anywhere.',
              },
            ].map(({ n, title, desc }) => (
              <div key={n} className="lp-step">
                <div className="lp-step-num">{n}</div>
                <div className="lp-step-body">
                  <div className="lp-step-title">{title}</div>
                  <p className="lp-step-desc">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <hr className="lp-divider" />

      {/* ── Template ── */}
      <div className="lp-section-gray">
        <div className="lp-wrap">
          <div className="lp-eyebrow">Template</div>
          <h2 className="lp-h2">The comparison video<br />template.</h2>
          <p className="lp-lead">Comes with a downloadable .xlsx starter. Fill in your stats, upload, and render.</p>
          <Link href="/new/stats-cards" className="lp-tcard">
            <div className="lp-tcard-vis">
              {[
                { num: '99.9%', sub: 'OF PEOPLE', lbl: 'Ultra Rare' },
                { num: '1 in 100', sub: 'WORLDWIDE', lbl: 'Very Rare' },
                { num: '37.2T', sub: 'CELLS IN YOU', lbl: 'Complexity' },
              ].map(({ num, sub, lbl }) => (
                <div key={num} className="lp-hex-card">
                  <div className="lp-hex-stat">{num}</div>
                  <div className="lp-hex-sub">{sub}</div>
                  <div className="lp-hex-label">{lbl}</div>
                </div>
              ))}
            </div>
            <div className="lp-tcard-body">
              <div className="lp-tcard-tag">Comparison video</div>
              <div className="lp-tcard-name">Stats Cards</div>
              <p className="lp-tcard-desc">Animated hexagon stat cards with count-up numbers. The exact format behind viral probability comparison videos — &ldquo;How rare are you?&rdquo;, survival odds, world records.</p>
              <div className="lp-tcard-cta">Use this template →</div>
            </div>
          </Link>
        </div>
      </div>

      <hr className="lp-divider" />

      {/* ── Features ── */}
      <div className="lp-section">
        <div className="lp-wrap">
          <div className="lp-eyebrow">What&apos;s included</div>
          <h2 className="lp-h2">Everything you need.<br />Nothing you don&apos;t.</h2>
          <p className="lp-lead">Built for creators who have data and need a comparison video — not for motion designers.</p>
          <ul className="lp-features-grid">
            {FEATURES.map((f) => (
              <li key={f} className="lp-feature-item">
                <span className="lp-feature-check">✓</span>
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <hr className="lp-divider" />

      {/* ── Pricing ── */}
      <div id="pricing" className="lp-section-gray">
        <div className="lp-wrap">
          <div className="lp-eyebrow" style={{ textAlign: 'center' }}>Pricing</div>
          <h2 className="lp-h2" style={{ textAlign: 'center' }}>Pay once.<br />Own your video.</h2>
          <p className="lp-lead" style={{ textAlign: 'center' }}>No subscriptions. No monthly fees. Each render is one $5 Stripe payment.</p>
          <div className="lp-pricing-card">
            <div className="lp-pricing-top">
              <div className="lp-pricing-pill">Pay per render</div>
              <div className="lp-pricing-price">
                <span className="lp-pricing-currency">$</span>
                <span className="lp-pricing-amount">5</span>
                <span className="lp-pricing-per">per video</span>
              </div>
              <p className="lp-pricing-sub">One $5 payment. Cloud render starts immediately. 1080p MP4 ready in minutes.</p>
            </div>
            <ul className="lp-pricing-features">
              {[
                '1080p HD MP4 output',
                '16:9 or 9:16 aspect ratio',
                'Stats Cards template',
                'Dark, light, or neon theme',
                'No watermark',
                'Instant download',
                'Renders in under 5 minutes',
                'Commercial use included',
              ].map((f) => (
                <li key={f} className="lp-pricing-feat">
                  <span className="lp-pricing-feat-check">✓</span>
                  {f}
                </li>
              ))}
            </ul>
            <div className="lp-pricing-footer">
              <Link href="/templates" className="lp-pricing-btn">Make My Comparison Video →</Link>
              <p className="lp-pricing-note">Pay once per video · No subscription · No watermark</p>
            </div>
          </div>
        </div>
      </div>

      <hr className="lp-divider" />

      {/* ── FAQ ── */}
      <div id="faq" className="lp-section">
        <div className="lp-wrap">
          <div className="lp-eyebrow">FAQ</div>
          <h2 className="lp-h2">Questions answered.</h2>
          <p className="lp-lead">Everything you need to know before your first render.</p>
          <div className="lp-faq-list">
            {FAQS.map(({ q, a }) => (
              <details key={q} className="lp-faq-item">
                <summary className="lp-faq-q">
                  <span className="lp-faq-q-text">{q}</span>
                  <span className="lp-faq-icon">+</span>
                </summary>
                <div className="lp-faq-a">{a}</div>
              </details>
            ))}
          </div>
        </div>
      </div>

      {/* ── Final CTA ── */}
      <div className="lp-section-red">
        <div className="lp-cta-banner">
          <h2>Ready to make your<br />comparison video?</h2>
          <p>Spreadsheet to 1080p video in under 5 minutes. $5. No design skills required.</p>
          <Link href="/templates" className="lp-cta-banner-btn">
            Make My Video Now →
          </Link>
        </div>
      </div>

      {/* ── Footer ── */}
      <footer className="lp-footer">
        <Link href="/" className="lp-footer-logo">Data<span>To</span>Video</Link>
        <div className="lp-footer-links">
          <Link href="/templates" className="lp-footer-link">Templates</Link>
          <Link href="#how-it-works" className="lp-footer-link">How it works</Link>
          <Link href="#pricing" className="lp-footer-link">Pricing</Link>
          <Link href="#faq" className="lp-footer-link">FAQ</Link>
          <Link href="/sign-in" className="lp-footer-link">Sign in</Link>
        </div>
        <span className="lp-footer-copy">© 2025 DataToVideo</span>
      </footer>

    </div>
  )
}
