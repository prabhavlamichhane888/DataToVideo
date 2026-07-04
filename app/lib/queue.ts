import { Queue } from 'bullmq'
import { redisConnection } from '@/app/lib/redis'

export { redisConnection }

export const renderQueue = new Queue('render-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { age: 86400, count: 1000 },
    removeOnFail: { age: 604800, count: 5000 },
  },
})
