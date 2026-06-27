import { requireAdmin } from '@/app/lib/session'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin()

  return (
    <div style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}>
      <div style={{
        background: '#111', color: '#fff',
        padding: '8px 24px', fontSize: 12,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{
          background: '#FF2020', color: '#fff',
          padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: 11,
        }}>
          ADMIN
        </span>
        <span style={{ color: '#888' }}>{session.user.email}</span>
      </div>
      {children}
    </div>
  )
}
