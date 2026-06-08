import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { getTemplate } from '@/app/lib/templates'

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { templateId, title, theme, aspectRatio, sheetData } = await req.json()

  console.log('[POST /api/projects] sheetData received:', Array.isArray(sheetData) ? sheetData.length : 'not array', sheetData)

  if (!templateId || !title || !sheetData) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  if (!getTemplate(templateId)) {
    return NextResponse.json({ error: 'Unknown template' }, { status: 400 })
  }

  const project = await prisma.project.create({
    data: {
      templateId,
      title,
      theme: theme ?? 'default',
      aspectRatio: aspectRatio ?? '16:9',
      sheetData,
      userId: session.user.id,
    },
  })

  return NextResponse.json({ projectId: project.projectId })
}
