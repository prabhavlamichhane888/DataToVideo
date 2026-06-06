import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/app/lib/db'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params

  const project = await prisma.project.findUnique({
    where: { projectId },
    select: { videoUrl: true, title: true },
  })

  if (!project?.videoUrl) {
    return NextResponse.json({ error: 'Video not available' }, { status: 404 })
  }

  const response = await fetch(project.videoUrl)
  if (!response.ok) {
    return NextResponse.json({ error: 'Failed to fetch video' }, { status: 502 })
  }

  const arrayBuffer = await response.arrayBuffer()
  const filename = `${project.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.mp4`

  return new NextResponse(arrayBuffer, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': String(arrayBuffer.byteLength),
    },
  })
}
