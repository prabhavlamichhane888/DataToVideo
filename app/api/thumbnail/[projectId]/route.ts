import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'

// Kicks off a thumbnail (re)generation — cheap enough (single still frame, ~4 cards,
// sped-up entrance) that it doesn't need the full render status machinery, but still
// goes through the worker/queue rather than rendering inline here: renderStill still
// launches a headless Chromium instance, same class of "heavy" work the video render
// path is kept out of request handlers for.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params
  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { projectId: true },
  })
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // jobId distinct from the video render's own (`projectId`) so a queued/in-flight
  // video render job can never collide with a thumbnail job for the same project.
  await renderQueue.add('thumbnail', { projectId }, { jobId: `thumbnail-${projectId}` })

  return NextResponse.json({ status: true, message: 'Thumbnail queued' })
}

// Polling endpoint — thumbnailUrl stays null until the worker finishes.
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params
  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { thumbnailUrl: true },
  })
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ thumbnailUrl: project.thumbnailUrl })
}
