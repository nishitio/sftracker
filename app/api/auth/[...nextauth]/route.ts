import type { NextRequest } from 'next/server';

export async function GET(req: NextRequest, ctx: any) {
  const NextAuth = (await import('next-auth')).default as any;
  const { getAuthOptions } = await import('../../../../lib/auth/options');
  const options = await getAuthOptions();
  const handler = NextAuth(options);
  // @ts-ignore - NextAuth handler is a function accepting (req, ctx)
  return handler(req, ctx);
}

export async function POST(req: NextRequest, ctx: any) {
  const NextAuth = (await import('next-auth')).default as any;
  const { getAuthOptions } = await import('../../../../lib/auth/options');
  const options = await getAuthOptions();
  const handler = NextAuth(options);
  // @ts-ignore - NextAuth handler is a function accepting (req, ctx)
  return handler(req, ctx);
}
