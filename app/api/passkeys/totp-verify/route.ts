// MVP: passkeys + 2FA disabled
import { NextRequest, NextResponse } from 'next/server'

export async function POST(_req: NextRequest) {
  return NextResponse.json({ error: 'Not available' }, { status: 404 })
}

/* ── ORIGINAL CODE ────────────────────────────────────────────────────────────
import { prisma } from '@/app/lib/db'
import { redisConnection } from '@/app/lib/queue'

const isProd = process.env.NODE_ENV === 'production'

function base32Decode(input: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const str = input.replace(/=+$/, '').toUpperCase()
  const bits: number[] = []
  for (const c of str) {
    const idx = chars.indexOf(c)
    if (idx < 0) continue
    for (let i = 4; i >= 0; i--) bits.push((idx >> i) & 1)
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8))
  for (let i = 0; i < bytes.length; i++) {
    let b = 0
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j]
    bytes[i] = b
  }
  return bytes
}

async function hotp(secret: Uint8Array, counter: bigint): Promise<string> {
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign'])
  const buf = new ArrayBuffer(8)
  const view = new DataView(buf)
  view.setBigUint64(0, counter, false)
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf))
  const offset = mac[19] & 0xf
  const otp = (
    ((mac[offset] & 0x7f) << 24) |
    ((mac[offset + 1] & 0xff) << 16) |
    ((mac[offset + 2] & 0xff) << 8) |
    (mac[offset + 3] & 0xff)
  ) % 1_000_000
  return String(otp).padStart(6, '0')
}

async function verifyTOTP(secret: string, code: string): Promise<boolean> {
  const key = base32Decode(secret)
  const step = BigInt(Math.floor(Date.now() / 30000))
  for (let i = -1; i <= 1; i++) {
    if (await hotp(key, step + BigInt(i)) === code) return true
  }
  return false
}

async function hashToken(token: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Buffer.from(buf).toString('hex')
}

async function _POST(req: NextRequest) {
  const pendingToken = req.cookies.get('dtv_passkey_2fa_pending')?.value
  if (!pendingToken) {
    return NextResponse.json({ error: 'No pending authentication' }, { status: 400 })
  }

  const userId = await redisConnection.get(`passkey:pending:${pendingToken}`)
  if (!userId) {
    return NextResponse.json({ error: 'Authentication expired, please try again' }, { status: 400 })
  }

  const { code } = await req.json().catch(() => ({})) as { code?: string }
  if (!code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'Enter a 6-digit code' }, { status: 400 })
  }

  const twoFactor = await prisma.twoFactor.findFirst({ where: { userId } })
  if (!twoFactor) {
    return NextResponse.json({ error: 'Two-factor not configured' }, { status: 400 })
  }

  const valid = await verifyTOTP(twoFactor.secret, code)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid code' }, { status: 400 })
  }

  await redisConnection.del(`passkey:pending:${pendingToken}`)

  const sessionToken = crypto.randomUUID()
  const tokenHash = await hashToken(sessionToken)
  const now = new Date()

  await prisma.session.create({
    data: {
      id: crypto.randomUUID(),
      token: tokenHash,
      userId,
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
  response.cookies.set('dtv_passkey_2fa_pending', '', { maxAge: 0, path: '/' })
  return response
}
──────────────────────────────────────────────────────────────────────────── */
