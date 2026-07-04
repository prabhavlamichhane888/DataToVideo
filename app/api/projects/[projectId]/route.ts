import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { parseProjectFields } from '@/app/lib/project-fields'

// Used both for a plain title rename (project detail page) and for autosaving the
// full editor state while a draft is being built (see app/new/[slug]/useAutosave.ts).
// Either caller sends `title`; only the autosave caller sends the rest, and
// parseProjectFields leaves fields it never received untouched.
export async function PATCH(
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

  const body = await req.json()
  const { title } = body
  if (!title || typeof title !== 'string' || !title.trim()) {
    return NextResponse.json({ error: 'Title required' }, { status: 400 })
  }

  const updated = await prisma.project.update({
    where: { projectId },
    data: { title: title.trim(), ...parseProjectFields(body) },
    select: { title: true },
  })

  return NextResponse.json({ title: updated.title })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params
  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { status: true },
  })
  if (!project) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const active = ['QUEUED', 'GENERATING', 'FINALIZING', 'RETRYING']
  if (active.includes(project.status)) {
    return NextResponse.json({ error: 'Cannot delete an active render. Cancel first.' }, { status: 400 })
  }

  await prisma.project.delete({ where: { projectId } })
  return NextResponse.json({ ok: true })
}
