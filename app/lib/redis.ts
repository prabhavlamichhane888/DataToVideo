import 'dotenv/config'
import { Redis } from 'ioredis'

export const redisConnection = new Redis(
  process.env.UPSTASH_REDIS_URL ?? 'redis://localhost:6379',
  {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times) => {
      const delay = Math.min(times * 100, 2000)
      console.warn(`Redis reconnect attempt #${times}, retrying in ${delay}ms`)
      return delay
    },
    reconnectOnError: (err) => {
      if (err.message.includes('READONLY')) {
        console.warn('Redis READONLY error — reconnecting')
        return true
      }
      return false
    },
  }
)

redisConnection.on('connect', () => console.log('Redis connected'))
redisConnection.on('error', (err) => console.error('Redis error:', err))
