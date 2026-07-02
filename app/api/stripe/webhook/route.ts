// Disabled — replaced by Dodo Payments (see onPaymentSucceeded in app/lib/auth.ts).
// Kept for future reactivation; do not delete.
export {}
/*
import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'
import Stripe from 'stripe'

export const dynamic = 'force-dynamic'

const CREDITS_PER_PACK = 10

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY not set')
  return new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-05-28.basil' })
}

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!sig || !webhookSecret) {
    console.error('[webhook] Missing stripe-signature header or STRIPE_WEBHOOK_SECRET')
    return new Response('Configuration error', { status: 400 })
  }

  const stripe = getStripe()
  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret)
  } catch (err) {
    console.error('[webhook] Signature verification failed:', err)
    return new Response('Webhook signature invalid', { status: 400 })
  }

  // Only handle relevant event type
  if (event.type !== 'checkout.session.completed') {
    return new Response('OK', { status: 200 })
  }

  const session = event.data.object as Stripe.Checkout.Session

  const userId = session.metadata?.userId
  const projectId = session.metadata?.projectId

  if (!userId) {
    console.error('[webhook] Missing userId in metadata:', session.metadata)
    return new Response('Bad metadata', { status: 400 })
  }

  const credits = CREDITS_PER_PACK

  // ── Idempotency: reject replays ───────────────────────────────────────────
  try {
    await prisma.stripeEvent.create({ data: { id: event.id } })
  } catch {
    // Unique constraint violation = already processed
    console.log('[webhook] Duplicate event, skipping:', event.id)
    return new Response('OK', { status: 200 })
  }

  // ── Credit the user ───────────────────────────────────────────────────────
  await prisma.user.update({
    where: { id: userId },
    data: {
      renderCredits: { increment: credits },
      ...(session.customer ? { stripeCustomerId: session.customer as string } : {}),
    },
  })

  console.log(`[webhook] +${credits} credits → user ${userId}`)

  // ── Auto-queue the project that triggered this purchase ───────────────────
  if (projectId) {
    const project = await prisma.project.findUnique({
      where: { projectId, userId },
      select: { status: true },
    })

    if (project?.status === 'DRAFT') {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: userId },
          data: { renderCredits: { decrement: 1 } },
        }),
        prisma.project.update({
          where: { projectId },
          data: { status: 'QUEUED' },
        }),
      ])
      await renderQueue.add('render', { projectId, userId }, { jobId: projectId })
      console.log(`[webhook] Queued render for project ${projectId}`)
    }
  }

  return new Response('OK', { status: 200 })
}
*/
