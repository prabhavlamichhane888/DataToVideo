import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/app/lib/db'
import { redisConnection } from '@/app/lib/queue'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params

  const [project, progressStr] = await Promise.all([
    prisma.project.findUnique({
      where: { projectId },
      select: { status: true, videoUrl: true },
    }),
    redisConnection.get(`render:progress:${projectId}`),
  ])

  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const renderProgress = progressStr !== null ? parseInt(progressStr) : null

  return NextResponse.json({ status: project.status, videoUrl: project.videoUrl, renderProgress })
}
