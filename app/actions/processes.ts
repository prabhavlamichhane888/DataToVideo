import { prisma } from '../lib/db'
import { redisConnection } from '../lib/queue'
import { renderVideo } from './render'

export const processes = async (projectId: string) => {
  const project = await prisma.project.findUnique({ where: { projectId }, select: { userId: true } })
  if (!project) return

  // QUEUED (first attempt) or RETRYING (BullMQ retry attempt) → GENERATING.
  // If the API already set CANCELLED/PAUSED (race: worker picked up job just
  // as user cancelled), bail out cleanly.
  // progress is deliberately left untouched here: a fresh render already defaults to 0
  // from Project's schema default, and a resumed/retried one restarts the encode from
  // frame 0 internally but should keep showing its last-known % rather than visibly
  // dropping back to 0 — render.ts floors new progress writes at this starting value.
  const started = await prisma.project.updateMany({
    where: { projectId, status: { in: ['QUEUED', 'RETRYING'] } },
    data: { status: 'GENERATING', stage: 'Generating' },
  })
  if (started.count === 0) {
    await redisConnection.del(`render:abort:${projectId}`)
    return
  }

  try {
    const videoUrl = await renderVideo(projectId)

    // Only set COMPLETED if still GENERATING/FINALIZING — API may have set
    // CANCELLED/PAUSED mid-render.
    const completed = await prisma.project.updateMany({
      where: { projectId, status: { in: ['GENERATING', 'FINALIZING'] } },
      data: { status: 'COMPLETED', progress: 100, stage: 'Completed', videoUrl },
    })

    // The only place a credit is ever deducted — a failed, cancelled, or paused render
    // never costs the user anything, only an actual completion does.
    if (completed.count > 0) {
      await prisma.user.update({ where: { id: project.userId }, data: { renderCredits: { decrement: 1 } } })
    }
  } catch (error) {
    const abortFlag = await redisConnection.get(`render:abort:${projectId}`)
    await redisConnection.del(`render:abort:${projectId}`)

    if (abortFlag) {
      // Status already set to CANCELLED or PAUSED by the API route — don't overwrite
      return
    }

    // Leave status as GENERATING — BullMQ may retry this job. The worker's
    // 'failed' handler owns the RETRYING/FAILED transition, since it's the
    // only place that reliably knows attemptsMade post-increment.
    throw error
  }
}
