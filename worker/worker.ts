import 'dotenv/config'
import { Worker } from 'bullmq'
import { Redis } from 'ioredis'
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
worker.on('failed', (job, err) => console.error(`Job ${job?.id} failed:`, err.message))
worker.on('error', (err) => console.error('Worker error:', err))

console.log('Worker started — waiting for jobs')
