import { prisma } from '@/app/lib/db'
import { renderQueue } from '@/app/lib/queue'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-05-28.basil',
})

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret)
  } catch {
    return new Response('Webhook signature invalid', { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const projectId = session.metadata?.projectId

    if (projectId) {
      await prisma.project.update({
        where: { projectId },
        data: { status: 'QUEUED' },
      })
      await renderQueue.add('render', { projectId }, { jobId: projectId })
    }
  }

  return new Response('OK', { status: 200 })
}
