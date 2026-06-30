import Link from 'next/link'
import { requireSession } from '@/app/lib/session'
import { prisma } from '@/app/lib/db'
import { SubscribeButton } from './SubscribeButton'

export default async function SubscribePage() {
  const session = await requireSession()

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { renderCredits: true },
  })

  return (
    <main style={{
      minHeight: '100vh',
      background: '#fff',
      fontFamily: 'var(--font-jakarta), sans-serif',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Nav */}
      <nav style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 40px',
        height: '56px',
        borderBottom: '1px solid #EBEBEB',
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
        <Link href="/sign-in" style={{ fontSize: '14px', color: '#666', textDecoration: 'none' }}>
          Sign out
        </Link>
      </nav>

      {/* Content */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 24px',
      }}>
        <div style={{ maxWidth: '520px', width: '100%', textAlign: 'center' }}>
          {/* Badge */}
          <div style={{
            display: 'inline-block',
            padding: '4px 12px',
            background: '#FFF2F2',
            border: '1px solid #FFCACA',
            color: '#FF2020',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            borderRadius: '4px',
            marginBottom: '24px',
          }}>
            One-time unlock
          </div>

          <h1 style={{
            fontSize: 'clamp(32px, 5vw, 52px)',
            fontWeight: 800,
            letterSpacing: '-0.04em',
            color: '#0A0A0A',
            margin: '0 0 16px',
            lineHeight: 1.05,
          }}>
            Turn your data into<br />
            <span style={{ color: '#FF2020' }}>viral videos</span>
          </h1>

          <p style={{
            color: '#666',
            fontSize: '17px',
            lineHeight: 1.65,
            margin: '0 0 48px',
          }}>
            Pay once, get 10 video renders. Upload your spreadsheet,
            pick a template, and export HD video — no subscription.
          </p>

          {/* What you get */}
          <div style={{
            background: '#FAFAFA',
            border: '1px solid #EBEBEB',
            borderRadius: '12px',
            padding: '28px 32px',
            marginBottom: '40px',
            textAlign: 'left',
          }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#999', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '16px' }}>
              Included
            </div>
            {[
              '10 HD video renders',
              'All templates — Stats Cards, Rankings, Timelines & more',
              'Custom themes, animations, and typography',
              'Background music & voiceover support',
              '1080p and 4K export',
              'Direct download as MP4',
            ].map(item => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: '1px solid #EBEBEB' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="7" fill="#FF2020" fillOpacity="0.12"/>
                  <path d="M5 8l2 2 4-4" stroke="#FF2020" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span style={{ fontSize: '14px', color: '#333', fontWeight: 500 }}>{item}</span>
              </div>
            ))}
          </div>

          <SubscribeButton />
        </div>
      </div>
    </main>
  )
}
