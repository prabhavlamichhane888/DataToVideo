import { config } from 'dotenv'
// tsx doesn't get Next.js's automatic .env.local-over-.env merge — replicate it here.
// Must use dynamic imports below: static `import` declarations are hoisted above
// this code per the ES module spec, so anything statically imported (bullmq,
// storage.ts, etc.) would read process.env before these config() calls ran.
config({ path: '.env' })
config({ path: '.env.local', override: true })

const log = (event: string, projectId: string, data?: Record<string, unknown>) =>
  console.log(`[${event}] project=${projectId}`, data ?? '')

async function main() {
  const { Worker, UnrecoverableError } = await import('bullmq')
  const { redisConnection } = await import('@/app/lib/redis')
  const { prisma } = await import('@/app/lib/db')
  const { processes } = await import('@/app/actions/processes')

  const worker = new Worker(
    'render-processing',
    async (job) => {
      const { projectId } = job.data as { projectId: string }
      const wallStart = Date.now()

      // Load the full record — the queue only carries projectId, not the payload.
      const project = await prisma.project.findUnique({ where: { projectId } })
      if (!project) throw new UnrecoverableError('Project record not found')
      // Guard against a race where the user cancelled before the worker picked it up
      if (project.status === 'CANCELLED') throw new UnrecoverableError('Project already cancelled')

      log('job.started', projectId, { templateId: project.templateId, attempt: job.attemptsMade + 1 })

      try {
        await processes(projectId)
      } catch (err: any) {
        log('job.error', projectId, { error: err.message, attempt: job.attemptsMade + 1 })
        throw err
      }

      log('job.completed', projectId, { durationMs: Date.now() - wallStart })
    },
    { connection: redisConnection, concurrency: 2 }
  )

  worker.on('completed', (job) => console.log(`Job ${job.id} completed`))

  // BullMQ has already decided the job failed (attempt errored) by the time this fires —
  // job.attemptsMade/job.opts.attempts are how we tell "will retry" from "exhausted retries".
  worker.on('failed', async (job, err) => {
    console.error(`Job ${job?.id} failed:`, err.message)

    if (!job) return

    const { projectId, userId } = job.data
    if (!projectId) return

    const hasRetriesLeft = job.attemptsMade < (job.opts.attempts ?? 1)

    if (hasRetriesLeft) {
      // BullMQ will re-run this job after its backoff delay — surface that in the UI
      // rather than leaving status stuck at GENERATING with no explanation.
      await prisma.project.updateMany({
        where: { projectId, status: { notIn: ['CANCELLED', 'PAUSED', 'COMPLETED'] } },
        data: { status: 'RETRYING', stage: 'Retrying', retryCount: job.attemptsMade, failureReason: err.message },
      })
      return
    }

    const failed = await prisma.project.updateMany({
      where: { projectId, status: { notIn: ['CANCELLED', 'PAUSED', 'COMPLETED'] } },
      data: { status: 'FAILED', stage: 'Failed', retryCount: job.attemptsMade, failureReason: err.message },
    })

    // Only refund if we actually transitioned to FAILED — a race where the user
    // cancelled/paused first already means no charge should be refunded twice.
    if (failed.count === 0 || !userId) return

    try {
      await prisma.user.update({
        where: { id: userId },
        data: { renderCredits: { increment: 1 } },
      })
      console.log(`Refunded 1 render credit to user ${userId}`)
    } catch (refundErr) {
      console.error(`Failed to refund credit to user ${userId}:`, refundErr)
    }
  })

  worker.on('error', (err) => console.error('Worker error:', err))

  console.log('Worker started — waiting for jobs')
}

main()
