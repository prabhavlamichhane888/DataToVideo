// MVP: passkeys disabled
import { NextRequest, NextResponse } from 'next/server'

export async function POST(_req: NextRequest) {
  return NextResponse.json({ error: 'Not available' }, { status: 404 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { verifyAuthenticationResponse } from '@simplewebauthn/server'
import type { AuthenticationResponseJSON, AuthenticatorTransportFuture } from '@simplewebauthn/types'
import { prisma } from '@/app/lib/db'
import { redisConnection } from '@/app/lib/queue'

const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

const ORIGIN = process.env.NODE_ENV === 'production'
  ? process.env.BETTER_AUTH_URL!
  : 'http://localhost:3000'

const isProd = process.env.NODE_ENV === 'production'

async function hashToken(token: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Buffer.from(buf).toString('hex')
}

function parseTransports(transports: string | null): AuthenticatorTransportFuture[] {
  if (!transports) return []
  try {
    const parsed = JSON.parse(transports)
    if (Array.isArray(parsed)) return parsed as AuthenticatorTransportFuture[]
  } catch {
    return transports.split(',').filter(Boolean) as AuthenticatorTransportFuture[]
  }
  return []
}

async function _POST(req: NextRequest) {
  const challenge = req.cookies.get('dtv_auth_challenge')?.value
  if (!challenge) return NextResponse.json({ error: 'Challenge expired' }, { status: 400 })

  const body: AuthenticationResponseJSON = await req.json()

  const passkey = await prisma.passkey.findUnique({ where: { id: body.id } })
  if (!passkey) return NextResponse.json({ error: 'Passkey not found' }, { status: 404 })

  let verification
  try {
    verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
      authenticator: {
        credentialID: passkey.id,
        credentialPublicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64')),
        counter: Number(passkey.counter),
        transports: parseTransports(passkey.transports),
      },
    })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }

  if (!verification.verified) {
    return NextResponse.json({ error: 'Verification failed' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { id: passkey.userId },
    select: { emailVerified: true, banned: true, twoFactorEnabled: true },
  })

  if (!user || !user.emailVerified) {
    return NextResponse.json({ error: 'Email not verified' }, { status: 401 })
  }
  if (user.banned) {
    return NextResponse.json({ error: 'Account suspended' }, { status: 403 })
  }

  await prisma.passkey.update({
    where: { id: passkey.id },
    data: { counter: BigInt(verification.authenticationInfo.newCounter) },
  })

  if (user.twoFactorEnabled) {
    const pendingToken = crypto.randomUUID()
    await redisConnection.set(`passkey:pending:${pendingToken}`, passkey.userId, 'EX', 300)

    const response = NextResponse.json({ requiresTwoFactor: true })
    response.cookies.set('dtv_passkey_2fa_pending', pendingToken, {
      httpOnly: true, secure: isProd, sameSite: 'strict', path: '/', maxAge: 300,
    })
    response.cookies.set('dtv_auth_challenge', '', { maxAge: 0, path: '/' })
    return response
  }

  const sessionToken = crypto.randomUUID()
  const tokenHash = await hashToken(sessionToken)
  const now = new Date()

  await prisma.session.create({
    data: {
      id: crypto.randomUUID(),
      token: tokenHash,
      userId: passkey.userId,
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      createdAt: now,
      updatedAt: now,
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? null,
      userAgent: req.headers.get('user-agent') ?? null,
    },
  })

  const cookieName = isProd ? '__Secure-dtv.session_token' : 'dtv.session_token'
  const response = NextResponse.json({ verified: true })
  response.cookies.set(cookieName, sessionToken, {
    httpOnly: true, secure: isProd, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
  })
  response.cookies.set('dtv_auth_challenge', '', { maxAge: 0, path: '/' })

  return response
}
──────────────────────────────────────────────────────────────────────────── */
