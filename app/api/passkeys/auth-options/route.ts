import { NextRequest, NextResponse } from 'next/server'
import { generateAuthenticationOptions } from '@simplewebauthn/server'
import { prisma } from '@/app/lib/db'

const RP_ID = process.env.NODE_ENV === 'production'
  ? new URL(process.env.BETTER_AUTH_URL!).hostname
  : 'localhost'

export async function POST(req: NextRequest) {
  // Optional: scope to a specific user's passkeys when email is provided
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
        transports: (pk.transports?.split(',').filter(Boolean) ?? []) as AuthenticatorTransport[],
      }))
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
