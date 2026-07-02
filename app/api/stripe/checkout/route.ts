// Disabled — replaced by Dodo Payments (see app/api/dodo/checkout/route.ts).
// Kept for future reactivation; do not delete.
export {}
/*
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'

const CREDITS_PER_PACK = 10

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY not set')
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-05-28.basil' })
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
  const appUrl = (process.env.BETTER_AUTH_URL ?? 'http://localhost:3000').replace(/\/$/, '')

  // ── No projectId: platform access purchase ────────────────────────────────
  if (!projectId) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { renderCredits: true, stripeCustomerId: true, email: true },
    })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    const priceId = process.env.STRIPE_RENDER_PACK_PRICE_ID
    if (!priceId) return NextResponse.json({ error: 'Stripe price not configured' }, { status: 500 })

    const stripe = getStripe()
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: 'payment',
      line_items: [{ price: priceId, quantity: 1 }],
      metadata: { userId: session.user.id, credits: String(CREDITS_PER_PACK) },
      success_url: `${appUrl}/dashboard?payment=success`,
      cancel_url: `${appUrl}/subscribe`,
      payment_intent_data: { metadata: { userId: session.user.id } },
    }
    if (user.stripeCustomerId) {
      params.customer = user.stripeCustomerId
    } else {
      params.customer_email = user.email
      params.customer_creation = 'always'
    }
    const checkoutSession = await stripe.checkout.sessions.create(params)
    return NextResponse.json({ url: checkoutSession.url })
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
      select: { renderCredits: true, stripeCustomerId: true, email: true },
    }),
  ])

  if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (project.status !== 'DRAFT') {
    return NextResponse.json({ error: 'Project already paid or rendering' }, { status: 409 })
  }

  // Has credits: skip Stripe, render immediately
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

  // No credits: send to buy more (Stripe checkout, auto-queues project on success)
  const priceId = process.env.STRIPE_RENDER_PACK_PRICE_ID
  if (!priceId) return NextResponse.json({ error: 'Stripe price not configured' }, { status: 500 })

  const stripe = getStripe()
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: 'payment',
    line_items: [{ price: priceId, quantity: 1 }],
    metadata: { userId: session.user.id, projectId, credits: String(CREDITS_PER_PACK) },
    success_url: `${appUrl}/projects/${projectId}/status`,
    cancel_url: `${appUrl}/new/${project.templateId}`,
    payment_intent_data: { metadata: { userId: session.user.id, projectId } },
  }
  if (user.stripeCustomerId) {
    params.customer = user.stripeCustomerId
  } else {
    params.customer_email = user.email
    params.customer_creation = 'always'
  }
  const checkoutSession = await stripe.checkout.sessions.create(params)
  return NextResponse.json({ url: checkoutSession.url })
}
*/
