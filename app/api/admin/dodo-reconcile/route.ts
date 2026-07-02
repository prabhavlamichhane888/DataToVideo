import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { fulfillDodoPayment } from '@/app/lib/dodo-fulfillment'

const CREDITS_PER_PACK = 10
const LOOKBACK_DAYS = 7
const MAX_PAGES = 10

interface DodoPayment {
  payment_id: string
  status: string
  created_at: string
  metadata?: Record<string, string>
}

function dodoHost() {
  return process.env.NODE_ENV === 'production' ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com'
}

// Payments succeeded in Dodo in the last LOOKBACK_DAYS that aren't recorded
// in our DodoEvent table — the case Dodo's own webhook retries (8x over
// ~24h) never fixed, e.g. a misconfigured or long-down endpoint.
async function findGaps(): Promise<DodoPayment[]> {
  const cutoff = Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  const gaps: DodoPayment[] = []

  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(`${dodoHost()}/payments?status=succeeded&page_size=50&page_number=${page}`, {
      headers: { Authorization: `Bearer ${process.env.DODO_PAYMENTS_API_KEY}` },
    })
    if (!res.ok) throw new Error(`Dodo payments list failed (${res.status})`)
    const { items } = (await res.json()) as { items: DodoPayment[] }
    if (items.length === 0) break

    const oldestOnPage = new Date(items[items.length - 1].created_at).getTime()

    const ids = items.map((p) => p.payment_id)
    const known = await prisma.dodoEvent.findMany({ where: { id: { in: ids } }, select: { id: true } })
    const knownIds = new Set(known.map((e) => e.id))
    gaps.push(...items.filter((p) => !knownIds.has(p.payment_id)))

    if (oldestOnPage < cutoff) break
  }

  return gaps
}

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const gaps = await findGaps()
  return NextResponse.json({ gaps: gaps.map((g) => ({ payment_id: g.payment_id, created_at: g.created_at, metadata: g.metadata })) })
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const gaps = await findGaps()
  const results = []

  for (const payment of gaps) {
    const userId = payment.metadata?.userId
    if (!userId) {
      results.push({ payment_id: payment.payment_id, result: 'missing-userId-metadata' })
      continue
    }
    const credits = Number(payment.metadata?.credits ?? CREDITS_PER_PACK)
    const projectId = payment.metadata?.projectId
    const result = await fulfillDodoPayment({ paymentId: payment.payment_id, userId, projectId, credits })
    results.push({ payment_id: payment.payment_id, result })
  }

  return NextResponse.json({ fixed: results })
}
