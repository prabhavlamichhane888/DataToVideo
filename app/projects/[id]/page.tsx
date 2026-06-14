import { redirect, notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import ProjectActions from './ProjectActions'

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
        <Link href="/dashboard" style={{
          fontFamily: 'var(--font-jetbrains), monospace', fontSize: '11px',
          color: 'var(--dtv-muted)', textDecoration: 'none',
          letterSpacing: '0.1em', textTransform: 'uppercase',
          border: '1px solid var(--dtv-border)', padding: '7px 16px',
        }}>
          ← Dashboard
        </Link>
      </nav>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '56px 48px' }}>
        {/* Header */}
        <div style={{
          fontFamily: 'var(--font-jetbrains), monospace',
          fontSize: 10, color: 'var(--dtv-muted)',
          letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 12,
        }}>
          {project.templateId} · {project.theme} · {project.aspectRatio}
        </div>
        <ProjectActions projectId={project.projectId} initialTitle={project.title} />

        {/* Video player */}
        {project.videoUrl && (
          <div style={{
            background: '#000', border: '1px solid var(--dtv-border)',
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
              background: 'var(--dtv-cyan)', color: 'var(--dtv-bg)',
              padding: '14px 32px', textDecoration: 'none',
              fontWeight: 700, fontSize: 14, letterSpacing: '0.04em',
            }}
          >
            ↓ Download MP4
          </a>
          <Link href="/templates" style={{
            background: 'none', border: '1px solid var(--dtv-border)',
            color: 'var(--dtv-text)', padding: '14px 24px', textDecoration: 'none',
            fontSize: 14, letterSpacing: '0.04em',
          }}>
            Create another
          </Link>
        </div>

        {/* Meta */}
        <div style={{
          marginTop: 40, paddingTop: 32, borderTop: '1px solid var(--dtv-border)',
          display: 'flex', gap: 40, flexWrap: 'wrap',
        }}>
          {[
            ['Created', new Date(project.createdAt).toLocaleDateString()],
            ['Template', project.templateId],
            ['Theme', project.theme],
            ['Ratio', project.aspectRatio],
            ['Status', project.status],
          ].map(([label, val]) => (
            <div key={label}>
              <div style={{
                fontFamily: 'var(--font-jetbrains), monospace',
                fontSize: 10, color: 'var(--dtv-muted)',
                letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4,
              }}>
                {label}
              </div>
              <div style={{ color: 'var(--dtv-text-bright)', fontSize: 14 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
