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

  const CANCELLABLE = ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING', 'PAUSED']
  if (!CANCELLABLE.includes(project.status)) {
    return NextResponse.json({ error: `Cannot cancel from ${project.status}` }, { status: 400 })
  }

  // PAUSED means the worker already unwound and exited — no queued/active job left to
  // touch, just flip the status.
  if (project.status !== 'PAUSED') {
    // Always set abort flag — guards race where QUEUED worker already dequeued the job
    await redisConnection.set(`render:abort:${projectId}`, 'cancel', 'EX', 3600)

    if (project.status === 'QUEUED') {
      const job = await renderQueue.getJob(projectId)
      await job?.remove()
    }
  }

  await prisma.project.update({ where: { projectId }, data: { status: 'CANCELLED' } })
  return NextResponse.json({ ok: true })
}
