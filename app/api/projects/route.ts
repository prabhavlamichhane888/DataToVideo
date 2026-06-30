import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { getTemplate } from '@/app/lib/templates'

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [projects, counts, dbUser] = await Promise.all([
    prisma.project.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        projectId: true,
        title: true,
        templateId: true,
        theme: true,
        aspectRatio: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.project.groupBy({
      by: ['status'],
      where: { userId: session.user.id },
      _count: { status: true },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true },
    }),
  ])

  const countMap = Object.fromEntries(counts.map(c => [c.status, c._count.status]))

  return NextResponse.json({
    projects,
    stats: {
      total: projects.length,
      completed: countMap['COMPLETED'] ?? 0,
      processing: (countMap['RENDERING'] ?? 0) + (countMap['QUEUED'] ?? 0),
      drafts: countMap['DRAFT'] ?? 0,
    },
    renderCredits: dbUser?.renderCredits ?? 0,
  })
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { templateId, title, theme, aspectRatio, layoutMode, quality, sheetData, musicUrl, musicVolume, voiceoverUrl, voiceoverVolume, musicStartSec, musicEndSec, voiceoverStartSec, voiceoverEndSec, cardShape, cardSize, shapeAreaScale, shapeScale, durationSecs, typography, backgroundColor, backgroundImage, animation, cardStatBg, cardInfoBg, shapeShadow, shadowSize, cardPaddingTop, cardPaddingRight, cardPaddingBottom, cardPaddingLeft, imageMode, showStat, showSublabel, showTitle, showDescription, titlePosition, infoPaddingScale, minInfoHeight, titleSectionBg, titleTextBg, descTextBg, titleTextBgPaddingV, titleTextBgPaddingH, shapeXOffset, shapeYOffset } = await req.json()

  console.log('[POST /api/projects] sheetData received:', Array.isArray(sheetData) ? sheetData.length : 'not array')

  if (!templateId || !title || !sheetData) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  if (!getTemplate(templateId)) {
    return NextResponse.json({ error: 'Unknown template' }, { status: 400 })
  }

  const project = await prisma.project.create({
    data: {
      templateId,
      title,
      theme: theme ?? 'default',
      aspectRatio: aspectRatio ?? '16:9',
      quality: quality ?? '1080p',
      sheetData,
      musicUrl: musicUrl ?? null,
      musicVolume: typeof musicVolume === 'number' ? musicVolume : 0.5,
      voiceoverUrl: voiceoverUrl ?? null,
      voiceoverVolume: typeof voiceoverVolume === 'number' ? voiceoverVolume : 1.0,
      musicStartSec: typeof musicStartSec === 'number' ? musicStartSec : null,
      musicEndSec: typeof musicEndSec === 'number' ? musicEndSec : null,
      voiceoverStartSec: typeof voiceoverStartSec === 'number' ? voiceoverStartSec : null,
      voiceoverEndSec: typeof voiceoverEndSec === 'number' ? voiceoverEndSec : null,
      cardShape: typeof cardShape === 'string' ? cardShape : 'hex',
      cardSize: typeof cardSize === 'number' ? cardSize : 1.0,
      shapeAreaScale: typeof shapeAreaScale === 'number' ? shapeAreaScale : 1.0,
      shapeScale: typeof shapeScale === 'number' ? shapeScale : 1.0,
      durationSecs: typeof durationSecs === 'number' && durationSecs > 0 ? durationSecs : null,
      typography: typography && typeof typography === 'object' ? typography : null,
      backgroundColor: typeof backgroundColor === 'string' && backgroundColor ? backgroundColor : null,
      backgroundImage: typeof backgroundImage === 'string' && backgroundImage ? backgroundImage : null,
      animation: animation && typeof animation === 'object' ? animation : null,
      styleConfig: {
        cardStatBg: cardStatBg ?? null,
        cardInfoBg: cardInfoBg ?? null,
        shapeShadow: shapeShadow ?? null,
        shadowSize: typeof shadowSize === 'number' ? shadowSize : null,
        cardPaddingTop: typeof cardPaddingTop === 'number' ? cardPaddingTop : null,
        cardPaddingRight: typeof cardPaddingRight === 'number' ? cardPaddingRight : null,
        cardPaddingBottom: typeof cardPaddingBottom === 'number' ? cardPaddingBottom : null,
        cardPaddingLeft: typeof cardPaddingLeft === 'number' ? cardPaddingLeft : null,
        layoutMode: layoutMode ?? null,
        imageMode: imageMode ?? null,
        showStat: typeof showStat === 'boolean' ? showStat : null,
        showSublabel: typeof showSublabel === 'boolean' ? showSublabel : null,
        showTitle: typeof showTitle === 'boolean' ? showTitle : null,
        showDescription: typeof showDescription === 'boolean' ? showDescription : null,
        titlePosition: titlePosition ?? null,
        infoPaddingScale: typeof infoPaddingScale === 'number' ? infoPaddingScale : null,
        minInfoHeight: typeof minInfoHeight === 'number' ? minInfoHeight : null,
        titleSectionBg: titleSectionBg ?? null,
        titleTextBg: titleTextBg ?? null,
        descTextBg: descTextBg ?? null,
        titleTextBgPaddingV: typeof titleTextBgPaddingV === 'number' ? titleTextBgPaddingV : null,
        titleTextBgPaddingH: typeof titleTextBgPaddingH === 'number' ? titleTextBgPaddingH : null,
        shapeXOffset: typeof shapeXOffset === 'number' ? shapeXOffset : null,
        shapeYOffset: typeof shapeYOffset === 'number' ? shapeYOffset : null,
      },
      userId: session.user.id,
    },
  })

  return NextResponse.json({ projectId: project.projectId })
}
