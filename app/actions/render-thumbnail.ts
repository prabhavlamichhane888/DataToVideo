import { prisma } from '../lib/db'
import { redisConnection } from '../lib/queue'
import { uploadFile } from '../lib/storage'
import { getBundle, getDimensions } from './render'
import { sampleRows, type StatsCardRow } from '../remotion/templates/StatsCards'

export class ThumbnailCancelledError extends Error {
  constructor() { super('Thumbnail generation cancelled') }
}

// Exactly matches the default "Fast Preview" page size — guarantees zero pagination
// scrolling in the still frame we capture below, regardless of the project's real
// row count or layout settings.
const THUMBNAIL_CARD_COUNT = 4
// How far into the (overridden, fast) entrance to capture — comfortably past every
// sampled card's slide-in + count-up, however slow the project's *real* animation
// settings are, since those are overridden below just for this render.
const THUMBNAIL_CAPTURE_FRAME = 60

// Default per-card background glow palette — a colorful ambient tint behind each card,
// never the shape/title/description colors themselves (those stay exactly as the real
// video renders them). Overridable per project via thumbnailConfig.cardColors.
export const THUMBNAIL_DEFAULT_PALETTE = ['#E91E8C', '#F5A623', '#00BCD4', '#43A047', '#7C4DFF']

export function pickThumbnailRows(rows: StatsCardRow[]): StatsCardRow[] {
  const featured = rows.filter(r => r.introFeatured)
  return featured.length > 0
    ? sampleRows(featured, THUMBNAIL_CARD_COUNT)
    : sampleRows(rows, THUMBNAIL_CARD_COUNT)
}

export function resolveThumbnailCardColors(config: unknown, cardCount: number): string[] {
  const configured = config && typeof config === 'object' && Array.isArray((config as { cardColors?: unknown }).cardColors)
    ? (config as { cardColors: unknown[] }).cardColors.filter((c): c is string => typeof c === 'string')
    : []
  return Array.from({ length: cardCount }, (_, i) => configured[i] ?? THUMBNAIL_DEFAULT_PALETTE[i % THUMBNAIL_DEFAULT_PALETTE.length])
}

export function resolveThumbnailGlowIntensity(config: unknown): number {
  const raw = config && typeof config === 'object' ? (config as { glowIntensity?: unknown }).glowIntensity : undefined
  return typeof raw === 'number' ? raw : 0.5
}

// Renders a single still frame of the project's own "stats-cards" composition — same
// component as the real video, just fed a curated 4-card sample with intro/outro
// stripped out and entrance animation sped way up, so a fixed frame reliably lands on
// "all sampled cards fully settled" no matter how the project's real animation is
// configured. No dedicated thumbnail composition needed.
export async function renderThumbnail(projectId: string): Promise<string> {
  const project = await prisma.project.findUnique({ where: { projectId } })
  if (!project) throw new Error('Project not found')

  const rows = Array.isArray(project.sheetData) ? (project.sheetData as unknown as StatsCardRow[]) : []
  const thumbnailRows = pickThumbnailRows(rows)

  const [width, height] = getDimensions(project.quality ?? '1080p', project.aspectRatio)
  const serveUrl = await getBundle()
  const { renderStill, selectComposition } = await import('@remotion/renderer')

  const sc = (project.styleConfig ?? {}) as Record<string, unknown>
  const inputProps = {
    rows: thumbnailRows,
    theme: project.theme,
    title: project.title,
    aspectRatio: project.aspectRatio,
    cardShape: project.cardShape ?? 'hex',
    cardSize: project.cardSize ?? 1.0,
    shapeAreaScale: project.shapeAreaScale ?? 1.0,
    shapeScale: project.shapeScale ?? 1.0,
    // Forced, not the project's own values — a fixed capture frame only reliably lands
    // on "settled" if entrance is fast and short regardless of the user's real speed.
    // animSpeed is a duration *multiplier*, not a speed (the "Fast" preset is 0.4, "Slow"
    // is 2.5) — 0.3 shortens slide/count-up well below the default, not stretches it.
    durationSecs: 4,
    animation: { staggerFrames: 1, animSpeed: 0.3, sequential: false, showIntro: false },
    // No intro/outro card in a thumbnail — go straight to the stat cards.
    introOutro: undefined,
    typography: project.typography ?? undefined,
    backgroundColor: project.backgroundColor ?? undefined,
    backgroundImage: project.backgroundImage ?? undefined,
    ...Object.fromEntries(Object.entries(sc).filter(([, v]) => v !== null && v !== undefined)),
    // Standalone thumbnail config, resolved last so nothing above can shadow it — a
    // colored glow behind each card, never the shape/title/description colors.
    cardBackgroundColors: resolveThumbnailCardColors(project.thumbnailConfig, thumbnailRows.length),
    cardGlowIntensity: resolveThumbnailGlowIntensity(project.thumbnailConfig),
  }

  const composition = await selectComposition({ serveUrl, id: 'stats-cards', inputProps })
  composition.width = width
  composition.height = height

  const captureFrame = Math.min(THUMBNAIL_CAPTURE_FRAME, Math.max(0, composition.durationInFrames - 1))

  // Same abort-flag-in-Redis pattern as the video render's cancel — a still frame is
  // fast, but the user should still be able to stop it mid-flight rather than wait out
  // whatever's left of the Chromium launch + capture.
  const { makeCancelSignal } = await import('@remotion/renderer')
  const { cancelSignal, cancel } = makeCancelSignal()
  const abortPoller = setInterval(() => {
    redisConnection.get(`thumbnail:abort:${projectId}`).then((flag) => {
      if (flag) { cancel(); clearInterval(abortPoller) }
    }).catch(() => {})
  }, 250)

  let buffer: Buffer | null
  try {
    ({ buffer } = await renderStill({
      composition,
      serveUrl,
      inputProps,
      frame: captureFrame,
      imageFormat: 'png',
      cancelSignal,
    }))
  } catch (err) {
    const abortFlag = await redisConnection.get(`thumbnail:abort:${projectId}`)
    if (abortFlag) throw new ThumbnailCancelledError()
    throw err
  } finally {
    clearInterval(abortPoller)
    await redisConnection.del(`thumbnail:abort:${projectId}`)
  }
  if (!buffer) throw new Error('Thumbnail render produced no image buffer')

  const url = await uploadFile(`thumbnails/${projectId}/thumbnail.png`, buffer, 'image/png')
  // Regenerating overwrites the same S3 key — a fixed URL would risk the browser (or a
  // CDN) serving a stale cached copy after a regenerate. Version it so the URL itself
  // changes every time.
  const versionedUrl = `${url}?v=${Date.now()}`
  await prisma.project.update({ where: { projectId }, data: { thumbnailUrl: versionedUrl } })
  return versionedUrl
}
