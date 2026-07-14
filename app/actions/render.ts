import { prisma } from '../lib/db'
import { redisConnection } from '../lib/queue'
import { uploadFile } from '../lib/storage'
import { applyIntroOutroMedia } from '../lib/video-concat'
import type { IntroOutroConfig } from '../remotion/templates/StatsCards'
import path from 'path'
import os from 'os'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'fs'

const LOCAL_RENDER = process.env.LOCAL_RENDER === 'true'

const QUALITY_DIMS: Record<string, { landscape: [number, number]; portrait: [number, number] }> = {
  '720p':  { landscape: [1280, 720],  portrait: [720,  1280] },
  '1080p': { landscape: [1920, 1080], portrait: [1080, 1920] },
  '1440p': { landscape: [2560, 1440], portrait: [1440, 2560] },
  '4K':    { landscape: [3840, 2160], portrait: [2160, 3840] },
}

export function getDimensions(quality: string, aspectRatio: string): [number, number] {
  const dims = QUALITY_DIMS[quality] ?? QUALITY_DIMS['1080p']
  return aspectRatio === '9:16' ? dims.portrait : dims.landscape
}

let bundleCache: string | null = null

export async function getBundle(): Promise<string> {
  if (bundleCache) return bundleCache
  const { bundle } = await import('@remotion/bundler')
  const entryPoint = path.join(process.cwd(), 'app', 'remotion', 'index.tsx')
  const root = process.cwd()
  bundleCache = await bundle({
    entryPoint,
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...config.resolve,
        alias: {
          ...((config.resolve?.alias as Record<string, string>) ?? {}),
          '@': root,
        },
      },
    }),
  })
  return bundleCache
}

export const renderVideo = async (projectId: string): Promise<string> => {
  if (LOCAL_RENDER) {
    const project = await prisma.project.findUnique({ where: { projectId } })
    if (!project) throw new Error('Project not found')

    // A resumed/retried render restarts the encode from frame 0, but should never make
    // the displayed progress go backwards — floor new writes at whatever was last shown.
    const progressFloor = project.progress ?? 0

    const outDir = mkdtempSync(path.join(os.tmpdir(), `render-${projectId}-`))
    const outFile = path.join(outDir, 'output.mp4')

    const [width, height] = getDimensions(project.quality ?? '1080p', project.aspectRatio)
    const serveUrl = await getBundle()

    const { renderMedia, selectComposition, makeCancelSignal } = await import('@remotion/renderer')

    const sc = (project.styleConfig ?? {}) as Record<string, unknown>
    const inputProps = {
      rows: project.sheetData,
      theme: project.theme,
      title: project.title,
      aspectRatio: project.aspectRatio,
      musicUrl: project.musicUrl ?? undefined,
      musicVolume: project.musicVolume,
      voiceoverUrl: project.voiceoverUrl ?? undefined,
      voiceoverVolume: project.voiceoverVolume,
      musicStartSec: project.musicStartSec ?? undefined,
      musicEndSec: project.musicEndSec ?? undefined,
      voiceoverStartSec: project.voiceoverStartSec ?? undefined,
      voiceoverEndSec: project.voiceoverEndSec ?? undefined,
      cardShape: project.cardShape ?? 'hex',
      cardSize: project.cardSize ?? 1.0,
      shapeAreaScale: project.shapeAreaScale ?? 1.0,
      shapeScale: project.shapeScale ?? 1.0,
      durationSecs: project.durationSecs ?? undefined,
      typography: project.typography ?? undefined,
      backgroundColor: project.backgroundColor ?? undefined,
      backgroundImage: project.backgroundImage ?? undefined,
      animation: project.animation ?? undefined,
      introOutro: project.introOutro ?? undefined,
      ...Object.fromEntries(Object.entries(sc).filter(([, v]) => v !== null && v !== undefined)),
    }

    console.log('[renderVideo LOCAL] rows count:', Array.isArray(project.sheetData) ? (project.sheetData as unknown[]).length : 'not array', project.sheetData)

    const composition = await selectComposition({
      serveUrl,
      id: project.templateId,
      inputProps,
    })

    composition.width = width
    composition.height = height
    // durationInFrames comes from calculateMetadata (or <Composition> default) — do not override

    const { cancelSignal, cancel } = makeCancelSignal()

    // Poll Redis abort flag and trigger cancel() if set — short interval since this is
    // just a cheap GET, and it's the entire latency budget for Pause/Cancel to register.
    const abortPoller = setInterval(() => {
      redisConnection.get(`render:abort:${projectId}`).then((flag) => {
        if (flag) {
          cancel()
          clearInterval(abortPoller)
        }
      }).catch(() => {})
    }, 250)

    let lastPct = -1
    try {
      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        outputLocation: outFile,
        inputProps,
        cancelSignal,
        onProgress: ({ progress }) => {
          const pct = Math.max(Math.floor(progress * 100), progressFloor)
          if (pct === lastPct) return
          lastPct = pct
          prisma.project.updateMany({ where: { projectId, status: 'GENERATING' }, data: { progress: pct } }).catch(() => {})
          console.log(`Render ${projectId}: ${pct}%`)
        },
      })
    } finally {
      clearInterval(abortPoller)
    }

    // Render is done — upload is the last irreversible step before COMPLETED.
    await prisma.project.updateMany({
      where: { projectId, status: 'GENERATING' },
      data: { status: 'FINALIZING', stage: 'Finalizing', progress: 90 },
    })

    const { outputPath, cleanup: cleanupConcat } = await applyIntroOutroMedia(
      outFile,
      project.introOutro as Partial<IntroOutroConfig> | null,
      [width, height]
    )
    const buffer = readFileSync(outputPath)
    cleanupConcat()
    rmSync(outDir, { recursive: true, force: true })
    return uploadFile(`renders/${projectId}/output.mp4`, buffer, 'video/mp4')
  }

  const project = await prisma.project.findUnique({ where: { projectId } })
  if (!project) throw new Error('Project not found')

  // Same floor as the local path — a resumed/retried render restarts the Lambda encode
  // from 0, but the displayed progress shouldn't visibly drop below what was last shown.
  const progressFloor = project.progress ?? 0

  const { renderMediaOnLambda, getRenderProgress } = await import('@remotion/lambda/client')
  const region = (process.env.AWS_REGION ?? 'eu-north-1') as Parameters<typeof renderMediaOnLambda>[0]['region']
  const functionName = process.env.REMOTION_FUNCTION_NAME!
  const serveUrl = process.env.REMOTION_SERVE_URL!

  const [width, height] = getDimensions(project.quality ?? '1080p', project.aspectRatio)

  const sc2 = (project.styleConfig ?? {}) as Record<string, unknown>
  const lambdaInputProps = {
    rows: project.sheetData,
    theme: project.theme,
    title: project.title,
    aspectRatio: project.aspectRatio,
    musicUrl: project.musicUrl ?? undefined,
    musicVolume: project.musicVolume,
    voiceoverUrl: project.voiceoverUrl ?? undefined,
    voiceoverVolume: project.voiceoverVolume,
    musicStartSec: project.musicStartSec ?? undefined,
    musicEndSec: project.musicEndSec ?? undefined,
    voiceoverStartSec: project.voiceoverStartSec ?? undefined,
    voiceoverEndSec: project.voiceoverEndSec ?? undefined,
    cardShape: project.cardShape ?? 'hex',
    cardSize: project.cardSize ?? 1.0,
    shapeAreaScale: project.shapeAreaScale ?? 1.0,
    shapeScale: project.shapeScale ?? 1.0,
    durationSecs: project.durationSecs ?? undefined,
    typography: project.typography ?? undefined,
    backgroundColor: project.backgroundColor ?? undefined,
    backgroundImage: project.backgroundImage ?? undefined,
    animation: project.animation ?? undefined,
    introOutro: project.introOutro ?? undefined,
    ...Object.fromEntries(Object.entries(sc2).filter(([, v]) => v !== null && v !== undefined)),
  }

  const { bucketName, renderId } = await renderMediaOnLambda({
    region,
    functionName,
    composition: project.templateId,
    serveUrl,
    codec: 'h264',
    inputProps: lambdaInputProps,
    forceWidth: width,
    forceHeight: height,
    framesPerLambda: 400,
  })

  // Abort flag is checked on its own short cadence, independent of the (slower, AWS-API-
  // hitting) progress poll below — Pause/Cancel latency shouldn't be gated behind that.
  const ABORT_CHECK_MS = 250
  const PROGRESS_POLL_MS = 2000

  let lastPct = -1
  let elapsedSinceProgressPoll = PROGRESS_POLL_MS // poll immediately on first iteration
  while (true) {
    const abortFlag = await redisConnection.get(`render:abort:${projectId}`)
    if (abortFlag) {
      // Lambda functions will run to completion but we abandon tracking
      throw new Error('Render aborted')
    }

    if (elapsedSinceProgressPoll >= PROGRESS_POLL_MS) {
      elapsedSinceProgressPoll = 0
      const progress = await getRenderProgress({ region, functionName, renderId, bucketName })

      if (progress.fatalErrorEncountered) {
        throw new Error(`Render failed: ${progress.errors?.[0]?.message ?? 'unknown'}`)
      }

      if (progress.done) {
        // Lambda has already uploaded the file — FINALIZING just covers persisting
        // the result URL below, but keep the status transition for UI consistency.
        await prisma.project.updateMany({
          where: { projectId, status: 'GENERATING' },
          data: { status: 'FINALIZING', stage: 'Finalizing', progress: 95 },
        })
        const rawUrl = progress.outputFile ?? `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${renderId}/out.mp4`

        const io = project.introOutro as Partial<IntroOutroConfig> | null
        const needsMediaConcat = (io?.introEnabled && io?.introMode === 'media') || (io?.outroEnabled && io?.outroMode === 'media')
        if (!needsMediaConcat) return rawUrl

        // Media-mode intro/outro: download Lambda's finished file, concat, re-upload to
        // our own bucket. Only taken when actually needed — the common case (no media
        // intro/outro) returns Lambda's URL directly, no extra round trip.
        const tmpDir = mkdtempSync(path.join(os.tmpdir(), `render-${projectId}-lambda-`))
        try {
          const downloadedPath = path.join(tmpDir, 'lambda-output.mp4')
          const res = await fetch(rawUrl)
          if (!res.ok) throw new Error(`Failed to download Lambda output: ${res.status}`)
          writeFileSync(downloadedPath, Buffer.from(await res.arrayBuffer()))

          const { outputPath, cleanup: cleanupConcat } = await applyIntroOutroMedia(downloadedPath, io, [width, height])
          const buffer = readFileSync(outputPath)
          cleanupConcat()
          return uploadFile(`renders/${projectId}/output.mp4`, buffer, 'video/mp4')
        } finally {
          rmSync(tmpDir, { recursive: true, force: true })
        }
      }

      const pct = Math.max(Math.floor(progress.overallProgress * 100), progressFloor)
      if (pct !== lastPct) {
        lastPct = pct
        await prisma.project.updateMany({ where: { projectId, status: 'GENERATING' }, data: { progress: pct } })
        console.log(`Render ${projectId}: ${pct}%`)
      }
    }

    await new Promise((r) => setTimeout(r, ABORT_CHECK_MS))
    elapsedSinceProgressPoll += ABORT_CHECK_MS
  }
}
