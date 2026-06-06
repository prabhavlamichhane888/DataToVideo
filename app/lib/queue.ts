import { Queue } from 'bullmq'
import { Redis } from 'ioredis'

export const redisConnection = new Redis(
  process.env.UPSTASH_REDIS_URL ?? 'redis://localhost:6379',
  { maxRetriesPerRequest: null, enableReadyCheck: false }
)

export const renderQueue = new Queue('render-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: 10,
    removeOnFail: 5,
  },
})
