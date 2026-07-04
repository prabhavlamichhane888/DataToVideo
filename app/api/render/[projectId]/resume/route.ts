import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { redisConnection, renderQueue } from '@/app/lib/queue'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params
  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { status: true },
  })
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const resumable = ['PAUSED', 'FAILED', 'CANCELLED'] as const
  if (!resumable.includes(project.status as typeof resumable[number])) {
    return NextResponse.json({ error: `Cannot resume/retry from ${project.status}` }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { renderCredits: true },
  })
  if (!user || user.renderCredits <= 0) {
    return NextResponse.json({ error: 'No render credits remaining', code: 'INSUFFICIENT_CREDITS' }, { status: 402 })
  }

  await redisConnection.del(`render:abort:${projectId}`)

  await prisma.$transaction([
    prisma.user.update({ where: { id: session.user.id }, data: { renderCredits: { decrement: 1 } } }),
    prisma.project.update({
      where: { projectId },
      data: { status: 'QUEUED', progress: 0, stage: 'Queued', retryCount: 0, failureReason: null },
    }),
  ])
  // Unique jobId avoids BullMQ dedup collision with the previous job
  await renderQueue.add('render', { projectId, userId: session.user.id }, { jobId: `${projectId}-${Date.now()}` })

  return NextResponse.json({ ok: true })
}
