import { auth } from '@/app/lib/auth'
import { toNextJsHandler } from 'better-auth/next-js'

const { GET, POST } = toNextJsHandler(auth)
export { GET, POST }
