import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import DeleteProjectButton from '@/app/components/DeleteProjectButton'

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  DRAFT: { bg: 'var(--dtv-border)', color: 'var(--dtv-muted)' },
  AWAITING_PAYMENT: { bg: '#2a1a0e', color: '#fb923c' },
  QUEUED: { bg: '#0e1a2a', color: '#60a5fa' },
  RENDERING: { bg: '#0e1a1a', color: '#34d399' },
  COMPLETED: { bg: '#0a1a0a', color: '#4ade80' },
  FAILED: { bg: '#1a0a0a', color: '#f87171' },
  PAUSED: { bg: '#1a1a0a', color: '#facc15' },
  CANCELLED: { bg: '#1a1014', color: '#a78bfa' },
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
      background: 'var(--dtv-bg)', minHeight: '100vh',
      fontFamily: 'var(--font-syne), sans-serif', color: 'var(--dtv-text)',
    }}>
      <nav style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '20px 48px', borderBottom: '1px solid var(--dtv-border)',
      }}>
        <Link href="/" style={{
          fontFamily: 'var(--font-jetbrains), monospace',
          fontSize: '12px', color: 'var(--dtv-cyan)',
          letterSpacing: '0.18em', textTransform: 'uppercase', textDecoration: 'none',
        }}>
          DATA<span style={{ color: 'var(--dtv-border-2)', margin: '0 1px' }}>▸</span>VIDEO
        </Link>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <Link href="/templates" style={{
            fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
            color: 'var(--dtv-cyan)', textDecoration: 'none',
            letterSpacing: '0.1em', textTransform: 'uppercase',
            background: '#00d4ff14', border: '1px solid #00d4ff33',
            padding: '8px 18px',
          }}>
            + New Project
          </Link>
          <form action="/api/auth/sign-out" method="POST">
            <button type="submit" style={{
              background: 'none', border: '1px solid var(--dtv-border)',
              color: 'var(--dtv-muted)', padding: '8px 16px', cursor: 'pointer',
              fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
              letterSpacing: '0.08em', textTransform: 'uppercase',
            }}>
              Sign out
            </button>
          </form>
        </div>
      </nav>

      <div style={{ padding: '48px' }}>
        <div style={{ marginBottom: 40 }}>
          <div style={{
            fontFamily: 'var(--font-jetbrains), monospace',
            fontSize: '10px', color: 'var(--dtv-muted)',
            letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 12,
          }}>
            [ your projects ]
          </div>
          <h1 style={{ color: 'var(--dtv-text-bright)', fontSize: 36, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            Dashboard
          </h1>
        </div>

        {projects.length === 0 ? (
          <div style={{
            border: '1px dashed var(--dtv-border)', padding: '80px',
            textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20,
          }}>
            <p style={{ color: 'var(--dtv-muted)', fontSize: 16, margin: 0 }}>No projects yet.</p>
            <Link href="/templates" style={{
              background: 'var(--dtv-cyan)', color: 'var(--dtv-bg)',
              padding: '12px 28px', textDecoration: 'none',
              fontWeight: 700, fontSize: 14, letterSpacing: '0.04em',
            }}>
              Choose a Template
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--dtv-border)' }}>
            {projects.map((project) => {
              const style = STATUS_STYLES[project.status] ?? STATUS_STYLES.DRAFT
              return (
                <div key={project.projectId} style={{
                  background: 'var(--dtv-bg)', padding: '24px 28px',
                  display: 'flex', alignItems: 'center', gap: 24,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: 'var(--dtv-text-bright)', fontSize: 18, fontWeight: 600, marginBottom: 4 }}>
                      {project.title}
                    </div>
                    <div style={{
                      fontFamily: 'var(--font-jetbrains), monospace',
                      fontSize: 11, color: 'var(--dtv-muted)', letterSpacing: '0.06em',
                    }}>
                      {project.templateId} · {project.theme} · {project.aspectRatio}
                    </div>
                  </div>

                  <span style={{
                    fontFamily: 'var(--font-jetbrains), monospace',
                    fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
                    padding: '4px 10px',
                    background: style.bg, color: style.color,
                    flexShrink: 0,
                  }}>
                    {project.status}
                  </span>

                  <div style={{ display: 'flex', gap: 12, flexShrink: 0, alignItems: 'center' }}>
                    {project.status === 'COMPLETED' && (
                      <Link href={`/projects/${project.projectId}`} style={{
                        fontFamily: 'var(--font-jetbrains), monospace',
                        fontSize: 11, color: '#4ade80', textDecoration: 'none',
                        border: '1px solid #4ade8033', padding: '6px 14px',
                        letterSpacing: '0.06em',
                      }}>
                        View
                      </Link>
                    )}
                    {(project.status === 'QUEUED' || project.status === 'RENDERING') && (
                      <Link href={`/projects/${project.projectId}/status`} style={{
                        fontFamily: 'var(--font-jetbrains), monospace',
                        fontSize: 11, color: '#60a5fa', textDecoration: 'none',
                        border: '1px solid #60a5fa33', padding: '6px 14px',
                        letterSpacing: '0.06em',
                      }}>
                        Watch
                      </Link>
                    )}
                    {(project.status === 'PAUSED' || project.status === 'CANCELLED' || project.status === 'FAILED') && (
                      <Link href={`/projects/${project.projectId}/status`} style={{
                        fontFamily: 'var(--font-jetbrains), monospace',
                        fontSize: 11, color: '#facc15', textDecoration: 'none',
                        border: '1px solid #facc1533', padding: '6px 14px',
                        letterSpacing: '0.06em',
                      }}>
                        Resume
                      </Link>
                    )}
                    {project.status === 'DRAFT' && (
                      <Link href={`/new/${project.templateId}`} style={{
                        fontFamily: 'var(--font-jetbrains), monospace',
                        fontSize: 11, color: 'var(--dtv-muted)', textDecoration: 'none',
                        border: '1px solid var(--dtv-border)', padding: '6px 14px',
                        letterSpacing: '0.06em',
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
