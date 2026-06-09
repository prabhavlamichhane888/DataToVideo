import { Queue } from 'bullmq'
import { Redis } from 'ioredis'

const redis = new Redis(process.env.UPSTASH_REDIS_URL ?? 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
})

const q = new Queue('render-processing', { connection: redis })

void (async () => {
  await q.obliterate({ force: true })
  console.log('Queue cleared.')
  await redis.quit()
  process.exit(0)
})()
