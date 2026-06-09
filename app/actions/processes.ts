import { prisma } from '../lib/db'
import { redisConnection } from '../lib/queue'
import { renderVideo } from './render'

export const processes = async (projectId: string) => {
  const project = await prisma.project.findUnique({ where: { projectId } })
  if (!project) throw new Error(`Project ${projectId} not found`)

  try {
    // Only transition QUEUED → RENDERING. If the API already set CANCELLED/PAUSED
    // (race: worker picked up job just as user cancelled), bail out cleanly.
    const started = await prisma.project.updateMany({
      where: { projectId, status: 'QUEUED' },
      data: { status: 'RENDERING' },
    })
    if (started.count === 0) {
      await redisConnection.del(`render:abort:${projectId}`)
      return
    }

    const videoUrl = await renderVideo(projectId)

    // Only set COMPLETED if still RENDERING — API may have set CANCELLED/PAUSED mid-render
    await prisma.project.updateMany({
      where: { projectId, status: 'RENDERING' },
      data: { status: 'COMPLETED', videoUrl },
    })
  } catch (error) {
    const abortFlag = await redisConnection.get(`render:abort:${projectId}`)
    await redisConnection.del(`render:abort:${projectId}`)

    if (abortFlag) {
      // Status already set to CANCELLED or PAUSED by the API route — don't overwrite
      return
    }

    await prisma.project.update({
      where: { projectId },
      data: { status: 'FAILED' },
    })
    throw error
  }
}
