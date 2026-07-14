import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { redisConnection, renderQueue } from '@/app/lib/queue'

// Mirrors the video render's own cancel route — same abort-flag-then-remove-if-queued
// pattern, just against the thumbnail job's own jobId/flag namespace so it can never
// collide with (or accidentally cancel) an in-flight video render for the same project.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params
  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { projectId: true },
  })
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Always set the abort flag — guards the race where the job already started (or the
  // worker hasn't picked it up yet, in which case removing it below is what matters).
  await redisConnection.set(`thumbnail:abort:${projectId}`, 'cancel', 'EX', 3600)

  const job = await renderQueue.getJob(`thumbnail-${projectId}`)
  if (job) {
    const state = await job.getState()
    if (state === 'waiting' || state === 'delayed') await job.remove()
  }

  return NextResponse.json({ ok: true })
}
