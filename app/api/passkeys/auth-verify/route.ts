import { NextRequest, NextResponse } from 'next/server'
import { verifyAuthenticationResponse } from '@simplewebauthn/server'
import type { AuthenticationResponseJSON, AuthenticatorTransportFuture } from '@simplewebauthn/types'
import { prisma } from '@/app/lib/db'

const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

const ORIGIN = process.env.NODE_ENV === 'production'
  ? process.env.BETTER_AUTH_URL!
  : 'http://localhost:3000'

const isProd = process.env.NODE_ENV === 'production'

export async function POST(req: NextRequest) {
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
        transports: (passkey.transports?.split(',').filter(Boolean) ?? []) as AuthenticatorTransportFuture[],
      },
    })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }

  if (!verification.verified) {
    return NextResponse.json({ error: 'Verification failed' }, { status: 400 })
  }

  // Prevent replay attacks
  await prisma.passkey.update({
    where: { id: passkey.id },
    data: { counter: BigInt(verification.authenticationInfo.newCounter) },
  })

  // Create a better-auth compatible session
  const sessionToken = crypto.randomUUID()
  const now = new Date()
  await prisma.session.create({
    data: {
      id: crypto.randomUUID(),
      token: sessionToken,
      userId: passkey.userId,
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      createdAt: now,
      updatedAt: now,
      ipAddress: req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? null,
      userAgent: req.headers.get('user-agent') ?? null,
    },
  })

  // Set the better-auth session cookie (matches cookiePrefix: 'dtv')
  const cookieName = isProd ? '__Secure-dtv.session_token' : 'dtv.session_token'
  const response = NextResponse.json({ verified: true })
  response.cookies.set(cookieName, sessionToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  response.cookies.set('dtv_auth_challenge', '', { maxAge: 0, path: '/' })

  return response
}
