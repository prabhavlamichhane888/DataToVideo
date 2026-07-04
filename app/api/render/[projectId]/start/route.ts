import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'
import { parseProjectFields } from '@/app/lib/project-fields'

// The one call the Render button makes (the other being the /stream SSE watch that
// follows). The body carries the final editor state so this doubles as the last save
// before queuing — the render never runs against data staler than what's on screen,
// even if autosave's last debounce hadn't landed yet.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    if (!session) return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 401 })

    const userId = session.user.id
    const { projectId } = await params

    // 1. Payload
    const body = await req.json().catch(() => ({}))
    const { title } = body
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      return NextResponse.json({ status: false, message: 'Title required' }, { status: 400 })
    }

    const project = await prisma.project.findUnique({
      where: { projectId, userId },
      select: { status: true },
    })
    if (!project) return NextResponse.json({ status: false, message: 'Not found' }, { status: 404 })
    if (project.status !== 'DRAFT') {
      return NextResponse.json({ status: false, message: 'Project already queued or rendered' }, { status: 409 })
    }

    // 2. Preflight render credit check
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { renderCredits: true },
    })
    if (!user || user.renderCredits <= 0) {
      return NextResponse.json(
        { status: false, message: 'No render credits remaining', code: 'INSUFFICIENT_CREDITS' },
        { status: 402 }
      )
    }

    // 3. Save project with all necessary info for the queue
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { renderCredits: { decrement: 1 } } }),
      prisma.project.update({
        where: { projectId },
        data: {
          ...(title ? { title: title.trim() } : {}),
          ...parseProjectFields(body),
          status: 'QUEUED',
        },
      }),
    ])

    // 4. Add to queue
    await renderQueue.add('render', { projectId, userId }, { jobId: projectId })

    // 5. Respond
    return NextResponse.json({
      status: true,
      message: 'Video rendering queued',
      data: { projectId },
    })
  } catch (error: any) {
    console.error(error.message)
    return NextResponse.json({ status: false, message: error.message }, { status: 500 })
  }
}
