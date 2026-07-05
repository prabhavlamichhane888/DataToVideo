import { execFile } from 'child_process'
import { promisify } from 'util'
import { mkdtempSync, writeFileSync, rmSync } from 'fs'
import path from 'path'
import os from 'os'
import ffmpegPath from 'ffmpeg-static'
import type { IntroOutroConfig } from '../remotion/templates/StatsCards'

const execFileAsync = promisify(execFile)

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])

async function runFfmpeg(args: string[]) {
  if (!ffmpegPath) throw new Error('ffmpeg-static did not resolve a binary for this platform')
  await execFileAsync(ffmpegPath, args)
}

async function downloadToFile(url: string, destPath: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`)
  writeFileSync(destPath, Buffer.from(await res.arrayBuffer()))
}

function extFromUrl(url: string): string {
  const ext = path.extname(url.split('?')[0])
  return ext || '.mp4'
}

// Scales+letterboxes to the main render's exact dimensions and normalizes fps/pixel
// format — required for the concat demuxer below, which needs matching formats across
// segments. A still image is first looped into a fixed-length clip of its own.
async function normalizeClip(srcPath: string, destPath: string, isImage: boolean, durationSecs: number, width: number, height: number) {
  const scalePad = `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,format=yuv420p`
  if (isImage) {
    await runFfmpeg(['-y', '-loop', '1', '-i', srcPath, '-t', String(durationSecs), '-vf', scalePad, '-r', '30', '-pix_fmt', 'yuv420p', destPath])
  } else {
    await runFfmpeg(['-y', '-i', srcPath, '-vf', scalePad, '-r', '30', '-pix_fmt', 'yuv420p', '-c:a', 'aac', destPath])
  }
}

// No-op fast path returns the original file untouched (cleanup is a no-op) when neither
// intro nor outro is in media mode — the common case, since most renders won't use it.
export async function applyIntroOutroMedia(
  mainFilePath: string,
  introOutro: Partial<IntroOutroConfig> | null | undefined,
  dimensions: [number, number],
): Promise<{ outputPath: string; cleanup: () => void }> {
  const introMedia = introOutro?.introEnabled && introOutro?.introMode === 'media' ? introOutro.introMediaUrl : null
  const outroMedia = introOutro?.outroEnabled && introOutro?.outroMode === 'media' ? introOutro.outroMediaUrl : null

  if (!introMedia && !outroMedia) return { outputPath: mainFilePath, cleanup: () => {} }

  const [width, height] = dimensions
  const workDir = mkdtempSync(path.join(os.tmpdir(), 'intro-outro-'))
  const cleanup = () => rmSync(workDir, { recursive: true, force: true })

  try {
    const segments: string[] = []

    if (introMedia) {
      const ext = extFromUrl(introMedia)
      const srcPath = path.join(workDir, `intro-src${ext}`)
      await downloadToFile(introMedia, srcPath)
      const normalizedPath = path.join(workDir, 'intro-normalized.mp4')
      await normalizeClip(srcPath, normalizedPath, IMAGE_EXTS.has(ext.toLowerCase()), introOutro?.introDurationSecs ?? 3, width, height)
      segments.push(normalizedPath)
    }

    segments.push(mainFilePath)

    if (outroMedia) {
      const ext = extFromUrl(outroMedia)
      const srcPath = path.join(workDir, `outro-src${ext}`)
      await downloadToFile(outroMedia, srcPath)
      const normalizedPath = path.join(workDir, 'outro-normalized.mp4')
      await normalizeClip(srcPath, normalizedPath, IMAGE_EXTS.has(ext.toLowerCase()), introOutro?.outroDurationSecs ?? 3, width, height)
      segments.push(normalizedPath)
    }

    const listPath = path.join(workDir, 'concat-list.txt')
    writeFileSync(listPath, segments.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'))

    const outputPath = path.join(workDir, 'final.mp4')
    await runFfmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outputPath])

    return { outputPath, cleanup }
  } catch (err) {
    cleanup()
    throw err
  }
}
