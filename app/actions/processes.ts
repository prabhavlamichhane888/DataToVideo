import { prisma } from '../lib/db'
import { redisConnection } from '../lib/queue'
import { renderVideo } from './render'

export const processes = async (projectId: string) => {
  // QUEUED (first attempt) or RETRYING (BullMQ retry attempt) → GENERATING.
  // If the API already set CANCELLED/PAUSED (race: worker picked up job just
  // as user cancelled), bail out cleanly.
  const started = await prisma.project.updateMany({
    where: { projectId, status: { in: ['QUEUED', 'RETRYING'] } },
    data: { status: 'GENERATING', stage: 'Generating', progress: 0 },
  })
  if (started.count === 0) {
    await redisConnection.del(`render:abort:${projectId}`)
    return
  }

  try {
    const videoUrl = await renderVideo(projectId)

    // Only set COMPLETED if still GENERATING/FINALIZING — API may have set
    // CANCELLED/PAUSED mid-render.
    await prisma.project.updateMany({
      where: { projectId, status: { in: ['GENERATING', 'FINALIZING'] } },
      data: { status: 'COMPLETED', progress: 100, stage: 'Completed', videoUrl },
    })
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
