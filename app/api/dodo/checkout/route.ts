import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'

const CREDITS_PER_PACK = 10

// `auth.api.dodoCheckoutSession()` doesn't execute correctly when called
// in-process (it's flagged `requireRequest: true` and silently resolves to
// `{}` instead of running) — go through the plugin's own mounted HTTP route
// instead, forwarding the browser's cookies + Origin.
async function createDodoCheckoutSession(
  payload: Record<string, unknown>,
  req: NextRequest,
  appUrl: string,
): Promise<{ url: string }> {
  const res = await fetch(`${appUrl}/api/auth/dodopayments/checkout-session`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      cookie: req.headers.get('cookie') ?? '',
      origin: req.headers.get('origin') ?? appUrl,
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message ?? `Dodo checkout session failed (${res.status})`)
  }
  return res.json()
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { projectId } = body as { projectId?: string }
  const appUrl = (process.env.BETTER_AUTH_URL ?? 'https://datatovideo.codetoship.com').replace(/\/$/, '')
  const productId = process.env.DODO_RENDER_PACK_PRODUCT_ID
  if (!productId) return NextResponse.json({ error: 'Dodo product not configured' }, { status: 500 })

  // ── No projectId: platform access purchase ────────────────────────────────
  if (!projectId) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true, dodoCustomerId: true, email: true },
    })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    try {
      const checkoutSession = await createDodoCheckoutSession(
        {
          product_cart: [{ product_id: productId, quantity: 1 }],
          metadata: { userId: session.user.id, credits: String(CREDITS_PER_PACK) },
          customer: user.dodoCustomerId ? { customer_id: user.dodoCustomerId } : { email: user.email },
          // return_url is ignored by the plugin — see successUrl in app/lib/auth.ts
        },
        req,
        appUrl,
      )
      return NextResponse.json({ url: checkoutSession.url })
    } catch (err) {
      console.error('[dodo-checkout] session creation failed:', err)
      return NextResponse.json({ error: 'Checkout creation failed' }, { status: 500 })
    }
  }

  // ── projectId: render an existing project ─────────────────────────────────
  if (typeof projectId !== 'string' || projectId.length > 100) {
    return NextResponse.json({ error: 'Valid projectId required' }, { status: 400 })
  }

  const [project, user] = await Promise.all([
    prisma.project.findUnique({
      where: { projectId, userId: session.user.id },
      select: { projectId: true, status: true, templateId: true },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true, dodoCustomerId: true, email: true },
    }),
  ])

  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (project.status !== 'DRAFT') {
    return NextResponse.json({ error: 'Project already paid or rendering' }, { status: 409 })
  }

  // Has credits: skip Dodo, render immediately
  if (user.renderCredits > 0) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: session.user.id },
        data: { renderCredits: { decrement: 1 } },
      }),
      prisma.project.update({
        where: { projectId },
        data: { status: 'QUEUED' },
      }),
    ])
    await renderQueue.add('render', { projectId, userId: session.user.id }, { jobId: projectId })
    return NextResponse.json({ url: `${appUrl}/projects/${projectId}/status` })
  }

  // No credits: send to buy more (Dodo checkout, auto-queues project on success)
  try {
    const checkoutSession = await createDodoCheckoutSession(
      {
        product_cart: [{ product_id: productId, quantity: 1 }],
        metadata: { userId: session.user.id, projectId, credits: String(CREDITS_PER_PACK) },
        customer: user.dodoCustomerId ? { customer_id: user.dodoCustomerId } : { email: user.email },
        // return_url is ignored by the plugin — see successUrl in app/lib/auth.ts
      },
      req,
      appUrl,
    )
    return NextResponse.json({ url: checkoutSession.url })
  } catch (err) {
    console.error('[dodo-checkout] session creation failed:', err)
    return NextResponse.json({ error: 'Checkout creation failed' }, { status: 500 })
  }
}
