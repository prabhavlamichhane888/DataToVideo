import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'
import { getTemplate } from '@/app/lib/templates'
import { parseProjectFields } from '@/app/lib/project-fields'

// Render button's only call now — no autosaved DRAFT row to update first. Creates the
// Project straight into QUEUED and publishes to the queue in the same request, mirroring
// how a generation job is created and enqueued in one shot.
export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    if (!session) return NextResponse.json({ status: false, message: 'Unauthorized' }, { status: 401 })

    const userId = session.user.id

    // 1. Payload
    const body = await req.json().catch(() => ({}))
    const { templateId, title, sheetData } = body

    if (!templateId || !title || !sheetData) {
      return NextResponse.json({ status: false, message: 'Missing required fields' }, { status: 400 })
    }
    if (!getTemplate(templateId)) {
      return NextResponse.json({ status: false, message: 'Unknown template' }, { status: 400 })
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

    // 3. Save project with all necessary info for the queue.
    // Credit is deducted only once the render actually COMPLETEs (processes.ts) — not
    // here — so a failed/cancelled/paused render never costs the user anything.
    const project = await prisma.project.create({
      data: {
        templateId,
        title: title.trim(),
        userId,
        status: 'QUEUED',
        ...parseProjectFields(body),
      },
    })

    // 4. Add to queue
    await renderQueue.add('render', { projectId: project.projectId, userId }, { jobId: project.projectId })

    // 5. Respond
    return NextResponse.json({
      status: true,
      message: 'Video rendering queued',
      data: { projectId: project.projectId },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error(message)
    return NextResponse.json({ status: false, message }, { status: 500 })
  }
}
