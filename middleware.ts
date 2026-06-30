import { NextRequest, NextResponse } from 'next/server'

const PROTECTED_PREFIXES = ['/dashboard', '/account', '/new', '/projects', '/subscribe']

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isProtected = PROTECTED_PREFIXES.some(p => pathname === p || pathname.startsWith(p + '/'))
  if (!isProtected) return NextResponse.next()

  // Cookie presence check at edge — full session validation happens in route handlers
  const isProd = process.env.NODE_ENV === 'production'
  const cookieName = isProd ? '__Secure-dtv.session_token' : 'dtv.session_token'
  if (!req.cookies.has(cookieName)) {
    const url = req.nextUrl.clone()
    url.pathname = '/sign-in'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/account/:path*', '/new/:path*', '/projects/:path*', '/subscribe/:path*'],
}
