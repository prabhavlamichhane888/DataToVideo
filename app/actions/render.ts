import { prisma } from '../lib/db'
import path from 'path'
import { mkdirSync } from 'fs'

const LOCAL_RENDER = process.env.LOCAL_RENDER === 'true'

const DURATIONS: Record<string, number> = {
  ranking: 180,
  leaderboard: 180,
  comparison: 180,
  'bar-chart-race': 300,
  timeline: 360,
}

let bundleCache: string | null = null

async function getBundle(): Promise<string> {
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

    const outDir = path.join(process.cwd(), 'local-storage', 'renders', projectId)
    const outFile = path.join(outDir, 'output.mp4')
    mkdirSync(outDir, { recursive: true })

    const isPortrait = project.aspectRatio === '9:16'
    const serveUrl = await getBundle()

    const { renderMedia, selectComposition } = await import('@remotion/renderer')

    const inputProps = {
      rows: project.sheetData,
      theme: project.theme,
      title: project.title,
      aspectRatio: project.aspectRatio,
    }

    const composition = await selectComposition({
      serveUrl,
      id: project.templateId,
      inputProps,
    })

    composition.width = isPortrait ? 1080 : 1920
    composition.height = isPortrait ? 1920 : 1080
    composition.durationInFrames = DURATIONS[project.templateId] ?? 180

    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      outputLocation: outFile,
      inputProps,
      onProgress: ({ progress }) =>
        console.log(`Render ${projectId}: ${Math.floor(progress * 100)}%`),
    })

    const appUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'
    return `${appUrl}/api/local-file/renders/${projectId}/output.mp4`
  }

  const project = await prisma.project.findUnique({ where: { projectId } })
  if (!project) throw new Error('Project not found')

  const { renderMediaOnLambda, getRenderProgress } = await import('@remotion/lambda/client')
  const region = (process.env.AWS_REGION ?? 'eu-north-1') as Parameters<typeof renderMediaOnLambda>[0]['region']
  const functionName = process.env.REMOTION_FUNCTION_NAME!
  const serveUrl = process.env.REMOTION_SERVE_URL!

  const isPortrait = project.aspectRatio === '9:16'

  const { bucketName, renderId } = await renderMediaOnLambda({
    region,
    functionName,
    composition: project.templateId,
    serveUrl,
    codec: 'h264',
    inputProps: {
      rows: project.sheetData,
      theme: project.theme,
      title: project.title,
      aspectRatio: project.aspectRatio,
    },
    width: isPortrait ? 1080 : 1920,
    height: isPortrait ? 1920 : 1080,
    durationInFrames: DURATIONS[project.templateId] ?? 180,
    framesPerLambda: 400,
  })

  while (true) {
    const progress = await getRenderProgress({ region, functionName, renderId, bucketName })

    if (progress.fatalErrorEncountered) {
      throw new Error(`Render failed: ${progress.errors?.[0]?.message ?? 'unknown'}`)
    }

    if (progress.done) {
      return (
        progress.outputFile ??
        `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${renderId}/out.mp4`
      )
    }

    console.log(`Render ${projectId}: ${Math.floor(progress.overallProgress * 100)}%`)
    await new Promise((r) => setTimeout(r, 2000))
  }
}
