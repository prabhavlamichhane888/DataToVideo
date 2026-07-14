import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

// Mirrors /api/download/[projectId] (video) exactly: a direct <a href> to the raw S3/
// MinIO URL either gets its `download` attribute ignored (cross-origin — browsers only
// honor it same-origin) or, in local dev, isn't reachable from the browser at all (MinIO's
// internal Docker endpoint). Proxying through the server side-steps both.
const ALLOWED_ORIGINS = new Set(
  [process.env.S3_PUBLIC_URL_BASE].filter(Boolean).map((url) => new URL(url!).origin)
)

function isAllowedUrl(url: string): boolean {
  try {
    const { origin } = new URL(url)
    return ALLOWED_ORIGINS.has(origin)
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
    select: { thumbnailUrl: true, title: true },
  })

  if (!project?.thumbnailUrl) {
    return NextResponse.json({ error: 'Thumbnail not available' }, { status: 404 })
  }
  // Strip the cache-busting ?v= query param before the origin check — new URL() handles
  // it fine either way, but the fetch below should hit the exact stored URL either way.
  if (!isAllowedUrl(project.thumbnailUrl)) {
    return NextResponse.json({ error: 'Thumbnail not available' }, { status: 404 })
  }

  const response = await fetch(project.thumbnailUrl)
  if (!response.ok) {
    return NextResponse.json({ error: 'Failed to fetch thumbnail' }, { status: 502 })
  }

  const filename = `${project.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-thumbnail.png`

  return new NextResponse(response.body, {
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
