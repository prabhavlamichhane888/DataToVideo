import { NextRequest } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const PUSH_MS = 3000
const ACTIVE_STATUSES = ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING', 'PAUSED'] as const

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return new Response('Unauthorized', { status: 401 })

  const userId = session.user.id
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false
      let timer: ReturnType<typeof setInterval> | null = null

      const close = () => {
        if (closed) return
        closed = true
        if (timer) clearInterval(timer)
        try {
          controller.close()
        } catch {}
      }

      const push = async () => {
        const projects = await prisma.project.findMany({
          where: { userId, status: { in: [...ACTIVE_STATUSES] } },
          select: { projectId: true, title: true, templateId: true, status: true, progress: true },
          orderBy: { createdAt: 'desc' },
        })
        const result = projects.map((p) => ({ ...p, renderProgress: p.progress }))
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ projects: result })}\n\n`))
        } catch {
          close()
        }
      }

      await push()
      if (!closed) timer = setInterval(push, PUSH_MS)
      req.signal.addEventListener('abort', close)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
