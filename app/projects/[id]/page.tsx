import { redirect, notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import ProjectActions from './ProjectActions'
import UserMenu from '@/app/components/UserMenu'

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect('/sign-in')

  const project = await prisma.project.findUnique({
    where: { projectId: id, userId: session.user.id },
  })

  if (!project) notFound()

  if (project.status !== 'COMPLETED') {
    redirect(`/projects/${id}/status`)
  }

  return (
    <main style={{
      background: '#fff', minHeight: '100vh',
      fontFamily: 'var(--font-jakarta), sans-serif', color: '#111',
    }}>
      <style>{`
        .pd-nav { padding: 0 32px; }
        .pd-body { max-width: 960px; margin: 0 auto; padding: 56px 32px; }
        .pd-meta { margin-top: 40px; padding-top: 32px; border-top: 1px solid #EBEBEB; display: flex; gap: 40px; flex-wrap: wrap; }
        @media (max-width: 768px) {
          .pd-nav { padding: 0 20px; }
          .pd-body { padding: 36px 20px; }
          .pd-meta { gap: 24px; }
        }
        @media (max-width: 640px) {
          .pd-nav { padding: 0 16px; }
          .pd-body { padding: 24px 16px; }
          .pd-meta { gap: 16px; margin-top: 28px; padding-top: 24px; }
        }
        @media (max-width: 400px) {
          .pd-body { padding: 20px 14px; }
        }
      `}</style>
      <nav className="pd-nav" style={{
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/dashboard" style={{
            fontSize: '13.5px', fontWeight: 500, color: '#555',
            textDecoration: 'none', border: '1px solid #EBEBEB',
            padding: '7px 16px', borderRadius: '6px',
          }}>
            ← Dashboard
          </Link>
          <UserMenu
            name={session.user.name ?? null}
            email={session.user.email}
            image={session.user.image ?? null}
          />
        </div>
      </nav>

      <div className="pd-body">
        {/* Meta breadcrumb */}
        <div style={{
          fontSize: 12, color: '#999',
          letterSpacing: '0.04em', marginBottom: 12,
        }}>
          {project.templateId} · {project.theme} · {project.aspectRatio}
        </div>
        <ProjectActions projectId={project.projectId} initialTitle={project.title} />

        {/* Video player */}
        {project.videoUrl && (
          <div style={{
            background: '#000', border: '1px solid #EBEBEB', borderRadius: '8px',
            marginBottom: 32, overflow: 'hidden',
            aspectRatio: project.aspectRatio === '9:16' ? '9/16' : '16/9',
            maxHeight: project.aspectRatio === '9:16' ? 600 : undefined,
          }}>
            <video
              src={project.videoUrl}
              controls
              style={{ width: '100%', height: '100%', display: 'block' }}
            />
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <a
            href={`/api/download/${project.projectId}`}
            style={{
              background: '#FF2020', color: '#fff',
              padding: '14px 32px', textDecoration: 'none',
              fontWeight: 700, fontSize: 15, borderRadius: '8px',
              boxShadow: '0 4px 16px rgba(255,32,32,0.24)',
            }}
          >
            ↓ Download MP4
          </a>
          <Link href="/templates" style={{
            background: 'none', border: '1px solid #EBEBEB', borderRadius: '8px',
            color: '#111', padding: '14px 24px', textDecoration: 'none',
            fontSize: 14,
          }}>
            Create another
          </Link>
        </div>

        {/* Meta */}
        <div className="pd-meta">
          {[
            ['Created', new Date(project.createdAt).toLocaleDateString()],
            ['Template', project.templateId],
            ['Theme', project.theme],
            ['Ratio', project.aspectRatio],
            ['Status', project.status],
          ].map(([label, val]) => (
            <div key={label}>
              <div style={{
                fontSize: 11, color: '#999',
                letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4,
                fontWeight: 600,
              }}>
                {label}
              </div>
              <div style={{ color: '#111', fontSize: 14, fontWeight: 600 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
