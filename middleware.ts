// Simple RBAC middleware for Next.js (edge)
// Note: Avoid Next.js imports to keep this file self-contained for static analysis.
// In a real app, import { NextResponse } from 'next/server' and use NextRequest type.

import { isAllowedPathForRole, getRoleFromCookie } from './lib/rbac'

export function middleware(request: any) {
  const url = request.nextUrl ?? new URL(request.url)
  const { pathname } = url

  const role = getRoleFromCookie(request.cookies?.get?.('role')?.value || request.headers?.get?.('cookie') || '')

  if (!isAllowedPathForRole(pathname, role)) {
    const redirectUrl = new URL('/unauthorized', url)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const NextResponse: any = (globalThis as any).NextResponse
    if (NextResponse && typeof NextResponse.redirect === 'function') {
      return NextResponse.redirect(redirectUrl)
    }
    return Response.redirect(redirectUrl)
  }
  // allow
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const NextResponse: any = (globalThis as any).NextResponse
  if (NextResponse && typeof NextResponse.next === 'function') {
    return NextResponse.next()
  }
  return new Response(null)
}

export const config = {
  matcher: ['/admin/:path*', '/influencer/:path*'],
}
