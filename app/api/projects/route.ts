import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { getTemplate } from '@/app/lib/templates'
import { parseProjectFields } from '@/app/lib/project-fields'

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [projects, counts, dbUser] = await Promise.all([
    prisma.project.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        projectId: true,
        title: true,
        templateId: true,
        theme: true,
        aspectRatio: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.project.groupBy({
      by: ['status'],
      where: { userId: session.user.id },
      _count: { status: true },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true },
    }),
  ])

  const countMap = Object.fromEntries(counts.map(c => [c.status, c._count.status]))

  return NextResponse.json({
    projects,
    stats: {
      total: projects.length,
      completed: countMap['COMPLETED'] ?? 0,
      processing: ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING'].reduce((sum, s) => sum + (countMap[s] ?? 0), 0),
      drafts: countMap['DRAFT'] ?? 0,
    },
    renderCredits: dbUser?.renderCredits ?? 0,
  })
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { templateId, title, sheetData } = body

  if (!templateId || !title || !sheetData) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  if (!getTemplate(templateId)) {
    return NextResponse.json({ error: 'Unknown template' }, { status: 400 })
  }

  const project = await prisma.project.create({
    data: {
      templateId,
      title: title.trim(),
      userId: session.user.id,
      ...parseProjectFields(body),
    },
  })

  return NextResponse.json({ projectId: project.projectId })
}
