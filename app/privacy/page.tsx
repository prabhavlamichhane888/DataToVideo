import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy — DataToVideo',
  description: 'How DataToVideo collects, uses, and protects your data.',
}

export default function PrivacyPage() {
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
        <span style={{ fontSize: 13, color: '#999' }}>Privacy Policy</span>
      </nav>

      {/* Content */}
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '56px 24px 80px' }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, color: '#0A0A0A', letterSpacing: '-0.03em', marginBottom: 8 }}>
          Privacy Policy
        </h1>
        <p style={{ fontSize: 13, color: '#999', marginBottom: 48 }}>Last updated: June 15, 2025</p>

        <Section title="1. What we collect">
          <p>When you create an account we collect your <strong>name and email address</strong>. When you upload a spreadsheet, the data in that file is stored temporarily to process your video render. We do not sell or share your data with third parties.</p>
        </Section>

        <Section title="2. Cookies">
          <p>We use cookies and similar technologies to:</p>
          <ul>
            <li>Keep you signed in across sessions</li>
            <li>Understand how visitors use the site (analytics)</li>
            <li>Remember your preferences</li>
          </ul>
          <p>You can decline cookies via the banner. Declining analytics cookies does not affect your ability to use the product.</p>
        </Section>

        <Section title="3. Payments">
          <p>Payments are processed by <strong>Dodo Payments</strong>. We do not store credit card numbers. Dodo Payments&apos; privacy policy applies to payment data.</p>
        </Section>

        <Section title="4. File storage">
          <p>Rendered MP4 files are stored in AWS S3. Spreadsheet data is deleted from our servers once rendering completes. Rendered videos are retained until you delete your project.</p>
        </Section>

        <Section title="5. Data retention">
          <p>Account data is retained until you request deletion. To delete your account and all associated data, email us at <a href="mailto:hello@datatovideo.com" style={{ color: '#FF2020' }}>hello@datatovideo.com</a>.</p>
        </Section>

        <Section title="6. Third-party services">
          <p>We use the following third-party services, each with their own privacy policies:</p>
          <ul>
            <li>Dodo Payments — payment processing</li>
            <li>AWS S3 — file storage</li>
            <li>Remotion Lambda — cloud video rendering</li>
            <li>Upstash Redis — job queue</li>
          </ul>
        </Section>

        <Section title="7. Your rights">
          <p>You have the right to access, correct, or delete your personal data at any time. Contact us at <a href="mailto:hello@datatovideo.com" style={{ color: '#FF2020' }}>hello@datatovideo.com</a>.</p>
        </Section>

        <Section title="8. Changes">
          <p>We may update this policy. Continued use of DataToVideo after changes constitutes acceptance of the updated policy.</p>
        </Section>

        <div style={{ marginTop: 48, paddingTop: 32, borderTop: '1px solid #EBEBEB' }}>
          <Link href="/terms" style={{ fontSize: 13, color: '#FF2020', marginRight: 24 }}>Terms of Service</Link>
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
