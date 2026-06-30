// MVP: passkeys disabled
import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({ error: 'Not available' }, { status: 404 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { generateRegistrationOptions } from '@simplewebauthn/server'
import { headers } from 'next/headers'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const RP_NAME = 'DataToVideo'
const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

async function _GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const existingPasskeys = await prisma.passkey.findMany({
    where: { userId: session.user.id },
    select: { id: true, transports: true },
  })

  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: RP_ID,
    userName: session.user.email,
    userDisplayName: session.user.name ?? session.user.email,
    attestationType: 'none',
    excludeCredentials: existingPasskeys.map(pk => ({
      id: pk.id,
      transports: parseTransports(pk.transports),
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  })

  const response = NextResponse.json(options)
  response.cookies.set('dtv_reg_challenge', options.challenge, {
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
