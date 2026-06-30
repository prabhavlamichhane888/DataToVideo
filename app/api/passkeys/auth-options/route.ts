// MVP: passkeys disabled
import { NextRequest, NextResponse } from 'next/server'

export async function POST(_req: NextRequest) {
  return NextResponse.json({ error: 'Not available' }, { status: 404 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { generateAuthenticationOptions } from '@simplewebauthn/server'
import { prisma } from '@/app/lib/db'

const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

async function _POST(req: NextRequest) {
  const { email } = await req.json().catch(() => ({ email: undefined })) as { email?: string }

  let allowCredentials: { id: string; transports?: AuthenticatorTransport[] }[] | undefined

  if (email) {
    const user = await prisma.user.findUnique({ where: { email } })
    if (user) {
      const passkeys = await prisma.passkey.findMany({
        where: { userId: user.id },
        select: { id: true, transports: true },
      })
      allowCredentials = passkeys.map(pk => ({
        id: pk.id,
        transports: parseTransports(pk.transports),
      }))
    }
    // Always return same shape regardless of whether email exists (prevent user enumeration)
    if (!allowCredentials || allowCredentials.length === 0) {
      allowCredentials = undefined
    }
  }

  const options = await generateAuthenticationOptions({
    rpID: RP_ID,
    userVerification: 'preferred',
    allowCredentials,
  })

  const response = NextResponse.json(options)
  response.cookies.set('dtv_auth_challenge', options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 5,
  })

  return response
}

function parseTransports(transports: string | null): AuthenticatorTransport[] {
  if (!transports) return []
  try {
    const parsed = JSON.parse(transports)
    if (Array.isArray(parsed)) return parsed as AuthenticatorTransport[]
  } catch {
    return transports.split(',').filter(Boolean) as AuthenticatorTransport[]
  }
  return []
}
──────────────────────────────────────────────────────────────────────────── */
