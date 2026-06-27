import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import DeleteProjectButton from '@/app/components/DeleteProjectButton'
import UserMenu from '@/app/components/UserMenu'

const STATUS_STYLES: Record<string, { bg: string; color: string }> = {
  DRAFT:            { bg: '#F7F7F7', color: '#999' },
  AWAITING_PAYMENT: { bg: '#FFF7ED', color: '#EA580C' },
  QUEUED:           { bg: '#EFF6FF', color: '#2563EB' },
  RENDERING:        { bg: '#F0FDF4', color: '#16A34A' },
  COMPLETED:        { bg: '#F0FDF4', color: '#16A34A' },
  FAILED:           { bg: '#FEF2F2', color: '#DC2626' },
  PAUSED:           { bg: '#FEFCE8', color: '#CA8A04' },
  CANCELLED:        { bg: '#FAF5FF', color: '#7C3AED' },
}

const STATUS_LABEL: Record<string, string> = {
  DRAFT:            'Draft',
  AWAITING_PAYMENT: 'Awaiting payment',
  QUEUED:           'Queued',
  RENDERING:        'Rendering',
  COMPLETED:        'Completed',
  FAILED:           'Failed',
  PAUSED:           'Paused',
  CANCELLED:        'Cancelled',
}

function greeting(name: string | null) {
  const hour = new Date().getHours()
  const time = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const first = name?.split(' ')[0] ?? null
  return first ? `${time}, ${first}` : time
}

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect('/sign-in')

  const [projects, counts] = await Promise.all([
    prisma.project.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.project.groupBy({
      by: ['status'],
      where: { userId: session.user.id },
      _count: { status: true },
    }),
  ])

  const countMap = Object.fromEntries(counts.map(c => [c.status, c._count.status]))
  const total = projects.length
  const completed = countMap['COMPLETED'] ?? 0
  const rendering = (countMap['RENDERING'] ?? 0) + (countMap['QUEUED'] ?? 0)
  const drafts = countMap['DRAFT'] ?? 0

  return (
    <main style={{
      background: '#F9F9F9', minHeight: '100vh',
      fontFamily: 'var(--font-jakarta), sans-serif', color: '#111',
    }}>
      <style>{`
        .db-nav { padding: 0 32px; }
        .db-body { max-width: 960px; margin: 0 auto; padding: 40px 24px; }
        .db-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 36px; }
        .db-proj-item { background: #fff; border: 1px solid #EBEBEB; border-radius: 10px; padding: 18px 22px; display: flex; align-items: center; gap: 20px; }
        .db-proj-info { flex: 1; min-width: 0; }
        .db-proj-actions { display: flex; gap: 8px; flex-shrink: 0; align-items: center; }
        .db-proj-badge { font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; padding: 4px 10px; border-radius: 20px; flex-shrink: 0; }
        @media (max-width: 768px) {
          .db-nav { padding: 0 20px; }
          .db-body { padding: 28px 16px; }
          .db-stats { grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 24px; }
        }
        @media (max-width: 640px) {
          .db-nav { padding: 0 16px; }
          .db-body { padding: 20px 14px; }
          .db-proj-item { flex-wrap: wrap; gap: 8px 12px; padding: 14px 16px; }
          .db-proj-info { flex: 0 0 100%; }
          .db-proj-actions { margin-left: auto; flex-wrap: wrap; }
        }
        @media (max-width: 400px) {
          .db-stats { grid-template-columns: repeat(2, 1fr); gap: 8px; }
          .db-stats-val { font-size: 22px !important; }
        }
      `}</style>
      {/* Nav */}
      <nav className="db-nav" style={{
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

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Link href="/templates" style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 16px', background: '#FF2020', color: '#fff',
            fontSize: 13, fontWeight: 700, borderRadius: 6,
            textDecoration: 'none',
            boxShadow: '0 2px 8px rgba(255,32,32,0.2)',
          }}>
            + New video
          </Link>
          <UserMenu
            name={session.user.name ?? null}
            email={session.user.email}
            image={session.user.image ?? null}
          />
        </div>
      </nav>

      <div className="db-body">

        {/* Greeting */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ margin: '0 0 4px', fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', color: '#111' }}>
            {greeting(session.user.name ?? null)}
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: '#666' }}>
            {total === 0 ? 'Start by choosing a template below.' : `You have ${total} project${total !== 1 ? 's' : ''} total.`}
          </p>
        </div>

        {/* Stats row */}
        <div className="db-stats">
          {[
            { label: 'Total projects', value: total, color: '#111' },
            { label: 'Completed',      value: completed, color: '#16A34A' },
            { label: 'Processing',     value: rendering, color: '#2563EB' },
            { label: 'Drafts',         value: drafts,    color: '#999' },
          ].map(stat => (
            <div
              key={stat.label}
              style={{
                background: '#fff', border: '1px solid #EBEBEB',
                borderRadius: 10, padding: '18px 20px',
              }}
            >
              <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 600, color: '#999', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                {stat.label}
              </p>
              <p className="db-stats-val" style={{ margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', color: stat.color }}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Project list */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.02em', color: '#111' }}>
            Projects
          </h2>
          {total > 0 && (
            <Link href="/templates" style={{ fontSize: 13, color: '#FF2020', fontWeight: 600, textDecoration: 'none' }}>
              + New video
            </Link>
          )}
        </div>

        {projects.length === 0 ? (
          <div style={{
            background: '#fff', border: '2px dashed #EBEBEB',
            borderRadius: 12, padding: '80px 40px',
            textAlign: 'center', display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 20,
          }}>
            <div style={{ fontSize: 40 }}>🎬</div>
            <div>
              <p style={{ color: '#111', fontSize: 16, fontWeight: 700, margin: '0 0 6px' }}>No projects yet</p>
              <p style={{ color: '#999', fontSize: 14, margin: 0 }}>Pick a template and upload your spreadsheet to get started.</p>
            </div>
            <Link href="/templates" style={{
              display: 'inline-flex', alignItems: 'center',
              background: '#FF2020', color: '#fff',
              padding: '14px 32px', textDecoration: 'none',
              fontWeight: 700, fontSize: 15, borderRadius: 8,
              boxShadow: '0 4px 16px rgba(255,32,32,0.24)',
            }}>
              Choose a template →
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {projects.map(project => {
              const style = STATUS_STYLES[project.status] ?? STATUS_STYLES.DRAFT
              const label = STATUS_LABEL[project.status] ?? project.status
              return (
                <div key={project.projectId} className="db-proj-item">
                  {/* Info */}
                  <div className="db-proj-info">
                    <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: '#111', letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {project.title}
                    </p>
                    <p style={{ margin: 0, fontSize: 12, color: '#999' }}>
                      {project.templateId} · {project.theme} · {project.aspectRatio} · {new Date(project.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Status badge */}
                  <span className="db-proj-badge" style={{
                    background: style.bg, color: style.color,
                  }}>
                    {label}
                  </span>

                  {/* Actions */}
                  <div className="db-proj-actions">
                    {project.status === 'COMPLETED' && (
                      <Link href={`/projects/${project.projectId}`} style={{
                        fontSize: 13, color: '#16A34A', textDecoration: 'none',
                        border: '1px solid #BBF7D0', padding: '6px 14px',
                        borderRadius: 6, fontWeight: 600,
                      }}>
                        View
                      </Link>
                    )}
                    {(project.status === 'QUEUED' || project.status === 'RENDERING') && (
                      <Link href={`/projects/${project.projectId}/status`} style={{
                        fontSize: 13, color: '#2563EB', textDecoration: 'none',
                        border: '1px solid #BFDBFE', padding: '6px 14px',
                        borderRadius: 6, fontWeight: 600,
                      }}>
                        Watch
                      </Link>
                    )}
                    {(project.status === 'PAUSED' || project.status === 'CANCELLED' || project.status === 'FAILED') && (
                      <Link href={`/projects/${project.projectId}/status`} style={{
                        fontSize: 13, color: '#CA8A04', textDecoration: 'none',
                        border: '1px solid #FDE68A', padding: '6px 14px',
                        borderRadius: 6, fontWeight: 600,
                      }}>
                        Resume
                      </Link>
                    )}
                    {project.status === 'DRAFT' && (
                      <Link href={`/new/${project.templateId}`} style={{
                        fontSize: 13, color: '#555', textDecoration: 'none',
                        border: '1px solid #EBEBEB', padding: '6px 14px',
                        borderRadius: 6, fontWeight: 500,
                      }}>
                        Continue
                      </Link>
                    )}
                    {project.status === 'AWAITING_PAYMENT' && (
                      <Link href={`/new/${project.templateId}`} style={{
                        fontSize: 13, color: '#EA580C', textDecoration: 'none',
                        border: '1px solid #FED7AA', padding: '6px 14px',
                        borderRadius: 6, fontWeight: 600,
                      }}>
                        Pay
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
