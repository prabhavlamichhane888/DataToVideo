import { NextResponse } from 'next/server'
import { generateRegistrationOptions } from '@simplewebauthn/server'
import { headers } from 'next/headers'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

const RP_NAME = 'DataToVideo'
const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

export async function GET() {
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
      transports: (pk.transports?.split(',') ?? []) as AuthenticatorTransport[],
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  })

  const response = NextResponse.json(options)
  // Store challenge in a short-lived httpOnly cookie
  response.cookies.set('dtv_reg_challenge', options.challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 60 * 5, // 5 min
  })

  return response
}
