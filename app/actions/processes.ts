import { prisma } from '../lib/db'
import { renderVideo } from './render'

export const processes = async (projectId: string) => {
  const project = await prisma.project.findUnique({ where: { projectId } })
  if (!project) throw new Error(`Project ${projectId} not found`)

  try {
    await prisma.project.update({
      where: { projectId },
      data: { status: 'RENDERING' },
    })

    const videoUrl = await renderVideo(projectId)

    await prisma.project.update({
      where: { projectId },
      data: { status: 'COMPLETED', videoUrl },
    })
  } catch (error) {
    await prisma.project.update({
      where: { projectId },
      data: { status: 'FAILED' },
    })
    throw error
  }
}
