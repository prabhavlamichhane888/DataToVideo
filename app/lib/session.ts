import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from './auth'
import { prisma } from './db'

type AuthUser = typeof auth.$Infer.Session.user & { role?: string }

/**
 * Non-throwing — returns null when unauthenticated.
 * Use in layouts/pages that render differently based on auth state.
 */
export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

/**
 * Throws redirect to /sign-in when no active session.
 * Use in any Server Component or Server Action that requires auth.
 */
export async function requireSession() {
  const session = await getSession()
  if (!session) redirect('/sign-in')
  return session
}

/**
 * Throws redirect to / when user is not an admin.
 * Use in admin route layouts and Server Actions.
 */
export async function requireAdmin() {
  const session = await requireSession()
  const user = session.user as AuthUser
  if (user.role !== 'admin') redirect('/')
  return session
}

/**
 * Redirects to /subscribe when the user has no render credits.
 * Use in any route that requires a paid platform subscription.
 */
export async function requirePaidAccess() {
  const session = await requireSession()
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { renderCredits: true },
  })
  if (!user || user.renderCredits <= 0) redirect('/subscribe')
  return session
}
