import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { redisConnection } from '@/app/lib/queue'

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ projects: [] })

  const projects = await prisma.project.findMany({
    where: {
      userId: session.user.id,
      status: { in: ['QUEUED', 'RENDERING', 'PAUSED'] },
    },
    select: { projectId: true, title: true, templateId: true, status: true },
    orderBy: { createdAt: 'desc' },
  })

  const progressValues = await Promise.all(
    projects.map((p) => redisConnection.get(`render:progress:${p.projectId}`))
  )

  const result = projects.map((p, i) => ({
    ...p,
    renderProgress: progressValues[i] !== null ? parseInt(progressValues[i]!) : null,
  }))

  return NextResponse.json({ projects: result })
}
