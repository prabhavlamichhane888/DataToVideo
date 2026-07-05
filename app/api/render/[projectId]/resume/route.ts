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

  // No credit decrement here — the credit is only ever deducted once the render
  // actually COMPLETEs (processes.ts), so retrying a failed/cancelled/paused render
  // doesn't cost a second credit on top of the one never charged for this attempt.
  await prisma.project.update({
    where: { projectId },
    // progress is deliberately left as-is — the encode restarts from frame 0
    // internally, but the UI should keep showing the last % rather than visibly
    // dropping back to 0 (render.ts floors new progress writes at this value).
    data: { status: 'QUEUED', stage: 'Queued', retryCount: 0, failureReason: null },
  })
  // Unique jobId avoids BullMQ dedup collision with the previous job
  await renderQueue.add('render', { projectId, userId: session.user.id }, { jobId: `${projectId}-${Date.now()}` })

  return NextResponse.json({ ok: true })
}
