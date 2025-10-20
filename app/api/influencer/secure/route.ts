import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    const { getToken } = await import('next-auth/jwt');
    const token = await getToken({ req: req as any, secret: process.env.NEXTAUTH_SECRET });
    const role = (token as any)?.role ?? 'guest';
    if (role !== 'influencer' && role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json({ ok: true, message: 'Welcome, influencer!' });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
