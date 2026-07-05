import { NextRequest } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const TERMINAL = new Set(['COMPLETED', 'FAILED', 'CANCELLED'])
// Pause/Cancel latency = this poll's cadence + the abort-flag check cadence in render.ts —
// kept short so a PAUSED/CANCELLED status shows up in the UI quickly, not after a lag.
const POLL_MS = 1000

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return new Response('Unauthorized', { status: 401 })

  const { projectId } = await params
  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { projectId: true },
  })
  if (!project) return new Response('Not found', { status: 404 })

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
        const proj = await prisma.project.findUnique({
          where: { projectId },
          select: { status: true, videoUrl: true, progress: true, stage: true, failureReason: true },
        })
        if (!proj) return close()

        const payload = {
          status: proj.status,
          videoUrl: proj.videoUrl,
          renderProgress: proj.progress,
          stage: proj.stage,
          failureReason: proj.failureReason,
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
        if (TERMINAL.has(proj.status)) close()
      }

      await push()
      if (!closed) timer = setInterval(push, POLL_MS)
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
