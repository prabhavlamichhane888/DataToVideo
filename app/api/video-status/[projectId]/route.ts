import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params

  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { status: true, videoUrl: true, progress: true, stage: true, failureReason: true },
  })

  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({
    status: project.status,
    videoUrl: project.videoUrl,
    renderProgress: project.progress,
    stage: project.stage,
    failureReason: project.failureReason,
  })
}
