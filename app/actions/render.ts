import { prisma } from '../lib/db'
import { redisConnection } from '../lib/queue'
import path from 'path'
import { mkdirSync } from 'fs'

const LOCAL_RENDER = process.env.LOCAL_RENDER === 'true'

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

    const { renderMedia, selectComposition, makeCancelSignal } = await import('@remotion/renderer')

    const inputProps = {
      rows: project.sheetData,
      theme: project.theme,
      title: project.title,
      aspectRatio: project.aspectRatio,
    }

    console.log('[renderVideo LOCAL] rows count:', Array.isArray(project.sheetData) ? (project.sheetData as unknown[]).length : 'not array', project.sheetData)

    const composition = await selectComposition({
      serveUrl,
      id: project.templateId,
      inputProps,
    })

    composition.width = isPortrait ? 1080 : 1920
    composition.height = isPortrait ? 1920 : 1080
    // durationInFrames comes from calculateMetadata (or <Composition> default) — do not override

    const { cancelSignal, cancel } = makeCancelSignal()

    // Poll Redis abort flag and trigger cancel() if set
    const abortPoller = setInterval(() => {
      redisConnection.get(`render:abort:${projectId}`).then((flag) => {
        if (flag) {
          cancel()
          clearInterval(abortPoller)
        }
      }).catch(() => {})
    }, 1000)

    try {
      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        outputLocation: outFile,
        inputProps,
        cancelSignal,
        onProgress: ({ progress }) => {
          const pct = Math.floor(progress * 100)
          redisConnection.set(`render:progress:${projectId}`, pct, 'EX', 3600).catch(() => {})
          console.log(`Render ${projectId}: ${pct}%`)
        },
      })
    } finally {
      clearInterval(abortPoller)
    }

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
    framesPerLambda: 400,
  })

  while (true) {
    const abortFlag = await redisConnection.get(`render:abort:${projectId}`)
    if (abortFlag) {
      // Lambda functions will run to completion but we abandon tracking
      throw new Error('Render aborted')
    }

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

    const pct = Math.floor(progress.overallProgress * 100)
    await redisConnection.set(`render:progress:${projectId}`, pct, 'EX', 3600)
    console.log(`Render ${projectId}: ${pct}%`)
    await new Promise((r) => setTimeout(r, 2000))
  }
}
