import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs/promises'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const CONTENT_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
}

const BASE_DIR = path.resolve(process.cwd(), 'local-storage')

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  if (process.env.LOCAL_S3 !== 'true') {
    return new NextResponse(null, { status: 404 })
  }

  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { path: pathParts } = await params
  const resolved = path.resolve(path.join(BASE_DIR, ...pathParts))

  if (!resolved.startsWith(BASE_DIR + path.sep)) {
    return new NextResponse(null, { status: 403 })
  }

  // Ownership check by category
  const [category, second] = pathParts
  if (category === 'card-images' || category === 'audio') {
    // Path: {category}/{userId}/{filename}
    if (!second || second !== session.user.id) {
      return new NextResponse(null, { status: 403 })
    }
  } else if (category === 'renders') {
    // Path: renders/{projectId}/output.mp4
    const projectId = second
    if (projectId) {
      const project = await prisma.project.findUnique({
        where: { projectId, userId: session.user.id },
        select: { projectId: true },
      })
      if (!project) return new NextResponse(null, { status: 403 })
    }
  }

  try {
    const file = await fs.readFile(resolved)
    const ext = pathParts[pathParts.length - 1].split('.').pop() ?? ''
    const contentType = CONTENT_TYPES[ext] ?? 'application/octet-stream'
    return new NextResponse(file, { headers: { 'Content-Type': contentType } })
  } catch {
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  }
}
