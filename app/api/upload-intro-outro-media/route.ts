import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { uploadFile } from '@/app/lib/storage'
import { randomUUID } from 'crypto'

// Video clips are bigger than the card-image/audio uploads elsewhere in the app.
const MAX_BYTES = 100 * 1024 * 1024 // 100 MB

const EXT_MAP: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
  'video/mp4': 'mp4', 'video/webm': 'webm',
}

function detectMediaType(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null
  // Images — same magic-byte sniffing as upload-card-image/route.ts.
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'image/png'
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'image/jpeg'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
  // MP4 — 'ftyp' box at byte offset 4.
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) return 'video/mp4'
  // WebM — EBML header.
  if (bytes[0] === 0x1A && bytes[1] === 0x45 && bytes[2] === 0xDF && bytes[3] === 0xA3) return 'video/webm'
  return null
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const fd = await req.formData()
  const file = fd.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  const bytes = await file.arrayBuffer()
  if (bytes.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: 'File must be under 100 MB' }, { status: 400 })
  }

  const detectedType = detectMediaType(new Uint8Array(bytes))
  if (!detectedType) {
    return NextResponse.json({ error: 'File must be a video (MP4, WebM) or image (PNG, JPG, GIF, WebP)' }, { status: 400 })
  }

  const ext = EXT_MAP[detectedType] ?? 'bin'
  const key = `intro-media/${session.user.id}/${randomUUID()}.${ext}`
  const url = await uploadFile(key, Buffer.from(bytes), detectedType)

  return NextResponse.json({ url })
}
