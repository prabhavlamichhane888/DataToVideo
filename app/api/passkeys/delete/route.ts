// MVP: passkeys disabled
import { NextRequest, NextResponse } from 'next/server'

export async function DELETE(_req: NextRequest) {
  return NextResponse.json({ error: 'Not available' }, { status: 404 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { headers } from 'next/headers'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

async function _DELETE(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await req.json() as { id: string }

  const passkey = await prisma.passkey.findUnique({ where: { id } })
  if (!passkey || passkey.userId !== session.user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.passkey.delete({ where: { id } })
  return NextResponse.json({ deleted: true })
}
──────────────────────────────────────────────────────────────────────────── */
