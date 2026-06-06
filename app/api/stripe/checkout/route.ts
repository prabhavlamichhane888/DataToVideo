import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'

// TODO: Replace with real Stripe checkout when STRIPE_SECRET_KEY is set
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await req.json()

  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
  })

  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  if (project.status !== 'DRAFT') {
    return NextResponse.json({ error: 'Project already paid or in progress' }, { status: 400 })
  }

  await prisma.project.update({
    where: { projectId },
    data: { status: 'QUEUED' },
  })

  await renderQueue.add('render', { projectId }, { jobId: projectId })

  const appUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'
  return NextResponse.json({ url: `${appUrl}/projects/${projectId}/status` })
}
