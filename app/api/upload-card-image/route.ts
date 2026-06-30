import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { uploadFile } from '@/app/lib/storage'
import { randomUUID } from 'crypto'

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

function detectImageType(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'image/png'
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'image/jpeg'
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif'
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp'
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
    return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 })
  }

  const detectedType = detectImageType(new Uint8Array(bytes))
  if (!detectedType) {
    return NextResponse.json({ error: 'File must be an image (PNG, JPG, GIF, WebP)' }, { status: 400 })
  }

  const extMap: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' }
  const ext = extMap[detectedType] ?? 'bin'
  const key = `card-images/${session.user.id}/${randomUUID()}.${ext}`
  const url = await uploadFile(key, Buffer.from(bytes), detectedType)

  return NextResponse.json({ url })
}
