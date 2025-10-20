import type { NextRequest } from 'next/server';

// Use dynamic import to avoid hard dependency during static analysis/tests that don't have next-auth installed
async function getToken(req: NextRequest): Promise<any | null> {
  try {
    const mod = await import('next-auth/jwt');
    const token = await mod.getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    return token as any;
  } catch {
    return null;
  }
}

async function getPathname(req: NextRequest): Promise<string> {
  // Next 13+ request nextUrl
  // Fallback to URL parse if needed
  try {
    return req.nextUrl.pathname;
  } catch {
    try {
      return new URL(req.url).pathname;
    } catch {
      return '/';
    }
  }
}

export async function middleware(req: NextRequest) {
  const { NextResponse } = await import('next/server');
  const { getAccessDecision, PUBLIC_PATHS, Roles, matchAny } = await import('./lib/auth/rbac');

  const pathname = await getPathname(req);

  // Always allow next-auth and static assets
  if (
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/assets') ||
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
  ) {
    return NextResponse.next();
  }

  const token = await getToken(req);
  const role = (token?.role as string) || Roles.Guest;

  const decision = getAccessDecision({ role: role as any, pathname });

  if (decision.allowed) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith('/api/');
  if (isApi) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // If not authorized, send to login for protected pages, preserving callback URL
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.searchParams.set('callbackUrl', req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  // Only run on relevant routes. Exclude static and public files.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|images|assets|public).*)',
  ],
};
