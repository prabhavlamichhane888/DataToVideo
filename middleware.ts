// Auth protection is handled per-route via Better Auth session checks (auth.api.getSession)
// No middleware needed — routes redirect to /sign-in when unauthenticated

export const config = {
  matcher: [],
}
