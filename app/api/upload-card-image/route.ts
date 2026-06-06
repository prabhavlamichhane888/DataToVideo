import { NextRequest, NextResponse } from 'next/server'
import { uploadFile } from '@/app/lib/storage'
import { randomUUID } from 'crypto'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp', 'image/svg+xml']
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export async function POST(req: NextRequest) {
  const fd = await req.formData()
  const file = fd.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'File must be an image (PNG, JPG, GIF, WebP, SVG)' }, { status: 400 })
  }

  const bytes = await file.arrayBuffer()
  if (bytes.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 })
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
  const key = `card-images/${randomUUID()}.${ext}`
  const url = await uploadFile(key, Buffer.from(bytes), file.type)

  return NextResponse.json({ url })
}
