import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { redisConnection } from '@/app/lib/queue'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params

  const [project, progressStr] = await Promise.all([
    prisma.project.findUnique({
      where: { projectId, userId: session.user.id },
      select: { status: true, videoUrl: true },
    }),
    redisConnection.get(`render:progress:${projectId}`),
  ])

  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const renderProgress = progressStr !== null ? parseInt(progressStr) : null

  return NextResponse.json({ status: project.status, videoUrl: project.videoUrl, renderProgress })
}
