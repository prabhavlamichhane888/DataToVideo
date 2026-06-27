import 'dotenv/config'
import { Worker } from 'bullmq'
import { Redis } from 'ioredis'
import { prisma } from '@/app/lib/db'
import { processes } from '@/app/actions/processes'

const connection = new Redis(
  process.env.UPSTASH_REDIS_URL ?? 'redis://localhost:6379',
  { maxRetriesPerRequest: null, enableReadyCheck: false }
)

connection.on('connect', () => console.log('Redis connected'))
connection.on('error', (err) => console.error('Redis error:', err))

const worker = new Worker(
  'render-processing',
  async (job) => {
    const { projectId } = job.data
    console.log(`Processing project ${projectId}`)
    await processes(projectId)
    console.log(`Completed project ${projectId}`)
  },
  { connection, concurrency: 2 }
)

worker.on('completed', (job) => console.log(`Job ${job.id} completed`))

worker.on('failed', async (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message)

  if (!job) return

  const isFinalAttempt = job.attemptsMade >= (job.opts.attempts ?? 1)
  if (!isFinalAttempt) return

  const { userId } = job.data
  if (!userId) return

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
