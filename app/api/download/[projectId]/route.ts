import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const ALLOWED_VIDEO_ORIGINS = new Set(
  [
    process.env.BETTER_AUTH_URL,
    process.env.S3_BUCKET_NAME && process.env.AWS_REGION
      ? `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com`
      : undefined,
  ].filter(Boolean) as string[]
)

function isAllowedVideoUrl(url: string): boolean {
  try {
    const { origin } = new URL(url)
    return ALLOWED_VIDEO_ORIGINS.has(origin)
  } catch {
    return false
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { projectId } = await params

  const project = await prisma.project.findUnique({
    where: { projectId, userId: session.user.id },
    select: { videoUrl: true, title: true },
  })

  if (!project?.videoUrl) {
    return NextResponse.json({ error: 'Video not available' }, { status: 404 })
  }

  if (!isAllowedVideoUrl(project.videoUrl)) {
    return NextResponse.json({ error: 'Video not available' }, { status: 404 })
  }

  const response = await fetch(project.videoUrl)
  if (!response.ok) {
    return NextResponse.json({ error: 'Failed to fetch video' }, { status: 502 })
  }

  const filename = `${project.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.mp4`

  return new NextResponse(response.body, {
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
