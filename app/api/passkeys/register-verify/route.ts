// MVP: passkeys disabled
import { NextRequest, NextResponse } from 'next/server'

export async function POST(_req: NextRequest) {
  return NextResponse.json({ error: 'Not available' }, { status: 404 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { verifyRegistrationResponse } from '@simplewebauthn/server'
import type { RegistrationResponseJSON } from '@simplewebauthn/types'
import { headers } from 'next/headers'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

const ORIGIN = process.env.NODE_ENV === 'production'
  ? process.env.BETTER_AUTH_URL!
  : 'http://localhost:3000'

async function _POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const challenge = req.cookies.get('dtv_reg_challenge')?.value
  if (!challenge) return NextResponse.json({ error: 'Challenge expired' }, { status: 400 })

  const body: RegistrationResponseJSON & { name?: string } = await req.json()
  const { name, ...registrationResponse } = body

  let verification
  try {
    verification = await verifyRegistrationResponse({
      response: registrationResponse,
      expectedChallenge: challenge,
      expectedOrigin: ORIGIN,
      expectedRPID: RP_ID,
    })
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 })
  }

  if (!verification.verified || !verification.registrationInfo) {
    return NextResponse.json({ error: 'Verification failed' }, { status: 400 })
  }

  const {
    credentialID,
    credentialPublicKey,
    counter,
    credentialDeviceType,
    credentialBackedUp,
  } = verification.registrationInfo

  const transports = registrationResponse.response.transports ?? []

  await prisma.passkey.create({
    data: {
      id: credentialID,
      publicKey: Buffer.from(credentialPublicKey).toString('base64'),
      userId: session.user.id,
      webauthnUserID: session.user.id,
      counter: BigInt(counter),
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      transports: JSON.stringify(transports),
      name: name?.trim() || null,
      createdAt: new Date(),
    },
  })

  const response = NextResponse.json({ verified: true })
  response.cookies.set('dtv_reg_challenge', '', { maxAge: 0, path: '/' })
  return response
}
──────────────────────────────────────────────────────────────────────────── */
