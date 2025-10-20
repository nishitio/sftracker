import { NextRequest, NextResponse } from 'next/server';
import { updateSchedule } from '../../../../lib/schedules/service';
import type { UpdatePostingScheduleInput } from '../../../../lib/schedules/types';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const update = body as UpdatePostingScheduleInput & { ack?: boolean };
    const role = (body && body.role) || 'ADMIN';
    const actorId = (body && body.actorId) || undefined;
    const next = await updateSchedule(params.id, update, { role, actorId, ip: req.headers.get('x-forwarded-for') || req.ip || null });
    if (!next) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(next);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Invalid request' }, { status: 400 });
  }
}
