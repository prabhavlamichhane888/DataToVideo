import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms of Service — DataToVideo',
  description: 'Terms and conditions for using DataToVideo.',
}

export default function TermsPage() {
  return (
    <div style={{
      background: '#fff',
      minHeight: '100vh',
      fontFamily: 'var(--font-jakarta, system-ui, sans-serif)',
      color: '#333',
    }}>
      {/* Nav */}
      <nav className="dtv-page-nav" style={{
        borderBottom: '1px solid #EBEBEB',
        height: 56,
        display: 'flex',
        alignItems: 'center',
        gap: 16,
      }}>
        <Link href="/" style={{ fontWeight: 800, fontSize: 15, color: '#111', letterSpacing: '-0.02em', textDecoration: 'none' }}>
          Data <span style={{ color: '#FF2020' }}>To</span> Video
        </Link>
        <span style={{ color: '#DDD', fontSize: 18 }}>/</span>
        <span style={{ fontSize: 13, color: '#999' }}>Terms of Service</span>
      </nav>

      {/* Content */}
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '56px 24px 80px' }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: 8 }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: 13, color: '#999', marginBottom: 48 }}>Last updated: June 15, 2025</p>

        <Section title="1. Acceptance">
          <p>By using DataToVideo you agree to these terms. If you do not agree, do not use the service.</p>
        </Section>

        <Section title="2. The service">
          <p>DataToVideo is a web application that converts spreadsheet data into animated infographic MP4 videos using pre-built Remotion templates. We do not provide video editing software, AI generation, or creative services beyond what is described on the site.</p>
        </Section>

        <Section title="3. Payments and refunds">
          <ul>
            <li>Each video render requires a one-time payment. There are no subscriptions.</li>
            <li>Payment is charged before rendering begins.</li>
            <li>If a render fails due to a server error on our side, you are not charged (or will receive a full refund).</li>
            <li>If the render fails because your spreadsheet data is invalid or malformed, no refund is issued. Validate your data before paying.</li>
            <li>Completed, successfully rendered videos are non-refundable.</li>
          </ul>
        </Section>

        <Section title="4. Your content">
          <p>You retain ownership of all data you upload. By uploading, you grant DataToVideo a limited license to process and render your data into a video. We do not claim ownership of your spreadsheet data or the resulting video.</p>
          <p>You are responsible for ensuring you have the right to use any data you upload. Do not upload confidential, copyrighted, or personally identifiable information of third parties without authorization.</p>
        </Section>

        <Section title="5. Acceptable use">
          <p>You may not use DataToVideo to create videos that:</p>
          <ul>
            <li>Contain false or misleading statistics presented as factual</li>
            <li>Violate any applicable law or regulation</li>
            <li>Infringe on third-party intellectual property rights</li>
            <li>Constitute harassment, hate speech, or defamation</li>
          </ul>
        </Section>

        <Section title="6. Output ownership">
          <p>Once you download your rendered MP4, you own it. You may use it commercially — YouTube, Instagram, client presentations, broadcasts — without restriction or royalty payment to DataToVideo, as long as the content itself is lawful.</p>
        </Section>

        <Section title="7. Disclaimer of warranties">
          <p>DataToVideo is provided &quot;as is&quot; without warranties of any kind. We do not guarantee uninterrupted availability, error-free rendering, or any specific output quality beyond what is shown in template previews.</p>
        </Section>

        <Section title="8. Limitation of liability">
          <p>To the maximum extent permitted by law, DataToVideo&apos;s total liability for any claim arising from use of the service is limited to the amount you paid for the specific render that caused the claim.</p>
        </Section>

        <Section title="9. Termination">
          <p>We reserve the right to suspend or terminate accounts that violate these terms. You may close your account at any time by contacting us at <a href="mailto:hello@datatovideo.com" style={{ color: '#FF2020' }}>hello@datatovideo.com</a>.</p>
        </Section>

        <Section title="10. Changes">
          <p>We may update these terms at any time. Continued use of DataToVideo after changes constitutes acceptance.</p>
        </Section>

        <Section title="11. Contact">
          <p>Questions? Email <a href="mailto:hello@datatovideo.com" style={{ color: '#FF2020' }}>hello@datatovideo.com</a>.</p>
        </Section>

        <div style={{ marginTop: 48, paddingTop: 32, borderTop: '1px solid #EBEBEB' }}>
          <Link href="/privacy" style={{ fontSize: 13, color: '#FF2020', marginRight: 24 }}>Privacy Policy</Link>
          <Link href="/" style={{ fontSize: 13, color: '#999' }}>← Back to home</Link>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111', marginBottom: 12 }}>{title}</h2>
      <div style={{ fontSize: 14.5, lineHeight: 1.75, color: '#444', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {children}
      </div>
    </div>
  )
}
