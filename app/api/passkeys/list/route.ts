// MVP: passkeys disabled
import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json([], { status: 200 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { headers } from 'next/headers'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

async function _GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const passkeys = await prisma.passkey.findMany({
    where: { userId: session.user.id },
    select: { id: true, name: true, createdAt: true, deviceType: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json(passkeys)
}
──────────────────────────────────────────────────────────────────────────── */
