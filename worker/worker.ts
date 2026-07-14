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
  const { renderThumbnail, ThumbnailCancelledError } = await import('@/app/actions/render-thumbnail')

  const worker = new Worker(
    'render-processing',
    async (job) => {
      const { projectId } = job.data as { projectId: string }
      const wallStart = Date.now()

      // Thumbnail jobs are a single still frame, not a full render — no status enum,
      // no credits, no cancel/retry status transitions, just generate + save the URL.
      if (job.name === 'thumbnail') {
        log('thumbnail.started', projectId, { attempt: job.attemptsMade + 1 })
        try {
          await renderThumbnail(projectId)
        } catch (err) {
          log('thumbnail.error', projectId, { error: err instanceof Error ? err.message : String(err), attempt: job.attemptsMade + 1 })
          // A deliberate user cancel shouldn't burn through BullMQ's retry budget.
          if (err instanceof ThumbnailCancelledError) throw new UnrecoverableError(err.message)
          throw err
        }
        log('thumbnail.completed', projectId, { durationMs: Date.now() - wallStart })
        return
      }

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
    // Thumbnail failures are logged only — must never touch the video's own status
    // fields (a project can be a DRAFT with no video attempt yet and still fail a
    // thumbnail regeneration).
    if (job.name === 'thumbnail') return

    const { projectId } = job.data
    if (!projectId) return

    const hasRetriesLeft = job.attemptsMade < (job.opts.attempts ?? 1)

    // No credit refund needed on either branch below — the credit is only ever
    // deducted on an actual COMPLETED (processes.ts), so a failed render was never
    // charged in the first place.
    if (hasRetriesLeft) {
      // BullMQ will re-run this job after its backoff delay — surface that in the UI
      // rather than leaving status stuck at GENERATING with no explanation.
      await prisma.project.updateMany({
        where: { projectId, status: { notIn: ['CANCELLED', 'PAUSED', 'COMPLETED'] } },
        data: { status: 'RETRYING', stage: 'Retrying', retryCount: job.attemptsMade, failureReason: err.message },
      })
      return
    }

    await prisma.project.updateMany({
      where: { projectId, status: { notIn: ['CANCELLED', 'PAUSED', 'COMPLETED'] } },
      data: { status: 'FAILED', stage: 'Failed', retryCount: job.attemptsMade, failureReason: err.message },
    })
  })

  worker.on('error', (err) => console.error('Worker error:', err))

  console.log('Worker started — waiting for jobs')
}

main()
