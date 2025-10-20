import { NextRequest, NextResponse } from 'next/server';
import { createSchedule, listSchedules } from '../../../lib/schedules/service';
import type { CreatePostingScheduleInput } from '../../../lib/schedules/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId') || undefined;
  const campaignId = searchParams.get('campaignId') || undefined;
  const limit = searchParams.get('limit');
  const offset = searchParams.get('offset');
  const res = await listSchedules({ userId, campaignId, limit: limit ? Number(limit) : undefined, offset: offset ? Number(offset) : undefined });
  return NextResponse.json(res);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = body as CreatePostingScheduleInput;
    const actorId = (body && body.actorId) || undefined;
    const record = await createSchedule(input, { role: 'ADMIN', actorId, ip: req.headers.get('x-forwarded-for') || req.ip || null });
    return NextResponse.json(record, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Invalid request' }, { status: 400 });
  }
}
