import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { uploadFile } from '@/app/lib/storage'
import { randomUUID } from 'crypto'

const ALLOWED_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/mp4', 'audio/x-m4a']
const MAX_BYTES = 20 * 1024 * 1024 // 20 MB

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const fd = await req.formData()
  const file = fd.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: 'File must be audio (MP3, WAV, OGG, AAC, M4A)' }, { status: 400 })
  }

  const bytes = await file.arrayBuffer()
  if (bytes.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: 'Audio must be under 20 MB' }, { status: 400 })
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'mp3'
  const key = `audio/${session.user.id}/${randomUUID()}.${ext}`
  const url = await uploadFile(key, Buffer.from(bytes), file.type)

  return NextResponse.json({ url })
}
