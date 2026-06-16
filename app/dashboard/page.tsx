import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import DeleteProjectButton from '@/app/components/DeleteProjectButton'

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  DRAFT: { bg: '#F7F7F7', color: '#999' },
  AWAITING_PAYMENT: { bg: '#FFF7ED', color: '#EA580C' },
  QUEUED: { bg: '#EFF6FF', color: '#2563EB' },
  RENDERING: { bg: '#F0FDF4', color: '#16A34A' },
  COMPLETED: { bg: '#F0FDF4', color: '#16A34A' },
  FAILED: { bg: '#FEF2F2', color: '#DC2626' },
  PAUSED: { bg: '#FEFCE8', color: '#CA8A04' },
  CANCELLED: { bg: '#FAF5FF', color: '#7C3AED' },
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect('/sign-in')

  const projects = await prisma.project.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <main style={{
      background: '#fff', minHeight: '100vh',
      fontFamily: 'var(--font-jakarta), sans-serif', color: '#111',
    }}>
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 32px', height: '56px',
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
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Link href="/templates" style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 18px', background: '#FF2020', color: '#fff',
            fontSize: '13.5px', fontWeight: 700, borderRadius: '6px',
            textDecoration: 'none', transition: 'background 0.15s',
          }}>
            + New Video
          </Link>
          <form action="/api/auth/sign-out" method="POST">
            <button type="submit" style={{
              background: 'none', border: '1px solid #EBEBEB',
              color: '#555', padding: '8px 16px', cursor: 'pointer',
              fontSize: '13.5px', fontWeight: 500,
              borderRadius: '6px', transition: 'border-color 0.15s',
            }}>
              Sign out
            </button>
          </form>
        </div>
      </nav>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
        <div style={{ marginBottom: 40 }}>
          <div style={{
            fontSize: '11px', fontWeight: 700, color: '#FF2020',
            letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 12,
          }}>
            Your Projects
          </div>
          <h1 style={{ color: '#111', fontSize: 36, fontWeight: 800, margin: 0, letterSpacing: '-0.03em' }}>
            Dashboard
          </h1>
        </div>

        {projects.length === 0 ? (
          <div style={{
            border: '2px dashed #EBEBEB', borderRadius: '12px', padding: '80px 40px',
            textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
          }}>
            <p style={{ color: '#999', fontSize: 16, margin: 0 }}>No videos yet.</p>
            <Link href="/templates" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: '#FF2020', color: '#fff',
              padding: '14px 32px', textDecoration: 'none',
              fontWeight: 700, fontSize: 15, borderRadius: '8px',
              boxShadow: '0 4px 16px rgba(255,32,32,0.24)',
            }}>
              Choose a Template →
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {projects.map((project) => {
              const style = STATUS_STYLES[project.status] ?? STATUS_STYLES.DRAFT
              return (
                <div key={project.projectId} style={{
                  background: '#fff', border: '1px solid #EBEBEB',
                  borderRadius: '8px', padding: '20px 24px', marginBottom: 8,
                  display: 'flex', alignItems: 'center', gap: 24,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: '#111', fontSize: 16, fontWeight: 700, marginBottom: 4, letterSpacing: '-0.01em' }}>
                      {project.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#999' }}>
                      {project.templateId} · {project.theme} · {project.aspectRatio}
                    </div>
                  </div>

                  <span style={{
                    fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
                    padding: '4px 10px', borderRadius: '4px',
                    background: style.bg, color: style.color,
                    flexShrink: 0,
                  }}>
                    {project.status}
                  </span>

                  <div style={{ display: 'flex', gap: 10, flexShrink: 0, alignItems: 'center' }}>
                    {project.status === 'COMPLETED' && (
                      <Link href={`/projects/${project.projectId}`} style={{
                        fontSize: 13, color: '#16A34A', textDecoration: 'none',
                        border: '1px solid #BBF7D0', padding: '6px 14px',
                        borderRadius: '6px', fontWeight: 600,
                      }}>
                        View
                      </Link>
                    )}
                    {(project.status === 'QUEUED' || project.status === 'RENDERING') && (
                      <Link href={`/projects/${project.projectId}/status`} style={{
                        fontSize: 13, color: '#2563EB', textDecoration: 'none',
                        border: '1px solid #BFDBFE', padding: '6px 14px',
                        borderRadius: '6px', fontWeight: 600,
                      }}>
                        Watch
                      </Link>
                    )}
                    {(project.status === 'PAUSED' || project.status === 'CANCELLED' || project.status === 'FAILED') && (
                      <Link href={`/projects/${project.projectId}/status`} style={{
                        fontSize: 13, color: '#CA8A04', textDecoration: 'none',
                        border: '1px solid #FDE68A', padding: '6px 14px',
                        borderRadius: '6px', fontWeight: 600,
                      }}>
                        Resume
                      </Link>
                    )}
                    {project.status === 'DRAFT' && (
                      <Link href={`/new/${project.templateId}`} style={{
                        fontSize: 13, color: '#555', textDecoration: 'none',
                        border: '1px solid #EBEBEB', padding: '6px 14px',
                        borderRadius: '6px', fontWeight: 500,
                      }}>
                        Continue
                      </Link>
                    )}
                    <DeleteProjectButton projectId={project.projectId} status={project.status} />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}
