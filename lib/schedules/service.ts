import crypto from 'node:crypto';
import { append, replaceById, filter, readAll } from './storage';
import type { CreatePostingScheduleInput, PostingScheduleRecord, UpdatePostingScheduleInput } from './types';
import { createPostingScheduleSchemaFor, updatePostingScheduleSchemaFor, type RoleContext } from '../validation';
import { createNotification } from '../notifications/service';
import { recordAudit } from '../audit/service';

function uuid(): string {
  if ((crypto as any).randomUUID) return (crypto as any).randomUUID();
  return ([1e7] as any +-1e3 +-4e3 +-8e3 +-1e11).replace(/[018]/g, (c: any) =>
    (c ^ (crypto.randomBytes(1)[0] & (15 >> (c / 4)))).toString(16)
  );
}

export async function createSchedule(input: CreatePostingScheduleInput, ctx: RoleContext & { actorId?: string | null; ip?: string | null } = { role: 'ADMIN' }): Promise<PostingScheduleRecord> {
  const schema = createPostingScheduleSchemaFor(ctx);
  const parsed = schema.parse({ ...input, scheduledAt: new Date(input.scheduledAt as any) });
  const now = new Date().toISOString();
  const record: PostingScheduleRecord = {
    id: uuid(),
    campaignId: parsed.campaignId,
    userId: parsed.userId,
    videoSubmissionId: parsed.videoSubmissionId ?? null,
    platform: parsed.platform,
    scheduledAt: (parsed.scheduledAt as Date).toISOString(),
    status: parsed.status ?? 'SCHEDULED',
    postUrl: parsed.postUrl,
    notes: parsed.notes,
    acknowledgedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await append(record);
  try {
    await recordAudit({
      actorId: ctx.actorId ?? undefined,
      action: 'posting_schedule.created',
      entityType: 'PostingSchedule',
      entityId: record.id,
      metadata: { campaignId: record.campaignId, userId: record.userId, platform: record.platform, scheduledAt: record.scheduledAt },
      ip: (ctx.ip ?? undefined) as any,
    });
  } catch {}
  try {
    await createNotification({
      role: 'influencer',
      userId: record.userId,
      title: 'New posting schedule assigned',
      body: `${record.platform} due ${new Date(record.scheduledAt).toLocaleString()}`,
      metadata: { scheduleId: record.id, campaignId: record.campaignId },
    });
  } catch {}
  return record;
}

export async function updateSchedule(id: string, update: UpdatePostingScheduleInput & { ack?: boolean }, ctx: RoleContext & { actorId?: string | null; ip?: string | null } = { role: 'ADMIN' }): Promise<PostingScheduleRecord | null> {
  // special case: ack
  if (update.ack) {
    const now = new Date().toISOString();
    const next = await replaceById(id, { acknowledgedAt: now, updatedAt: now });
    if (next) {
      try { await recordAudit({ actorId: ctx.actorId ?? undefined, action: 'posting_schedule.acknowledged', entityType: 'PostingSchedule', entityId: id, metadata: { userId: next.userId }, ip: (ctx.ip ?? undefined) as any }); } catch {}
    }
    return next;
  }
  const schema = updatePostingScheduleSchemaFor(ctx);
  const parsed = schema.parse({ ...update, scheduledAt: update.scheduledAt ? new Date(update.scheduledAt as any) : undefined });
  const now = new Date().toISOString();
  const next = await replaceById(id, {
    videoSubmissionId: parsed.videoSubmissionId ?? undefined,
    platform: parsed.platform ?? undefined,
    scheduledAt: parsed.scheduledAt ? (parsed.scheduledAt as Date).toISOString() : undefined,
    status: parsed.status ?? undefined,
    postUrl: parsed.postUrl ?? undefined,
    notes: parsed.notes ?? undefined,
    updatedAt: now,
  });
  if (next) {
    try {
      await recordAudit({
        actorId: ctx.actorId ?? undefined,
        action: 'posting_schedule.updated',
        entityType: 'PostingSchedule',
        entityId: id,
        metadata: { update: parsed },
        ip: (ctx.ip ?? undefined) as any,
      });
    } catch {}
    try {
      await createNotification({
        role: 'influencer',
        userId: next.userId,
        title: 'Posting schedule updated',
        body: `${next.platform} due ${new Date(next.scheduledAt).toLocaleString()}`,
        metadata: { scheduleId: next.id, campaignId: next.campaignId },
      });
    } catch {}
  }
  return next;
}

export async function listSchedules(params: { userId?: string; campaignId?: string; limit?: number; offset?: number }): Promise<{ items: PostingScheduleRecord[]; total: number }> {
  return filter(params);
}

export async function listAllSchedules(): Promise<PostingScheduleRecord[]> {
  return readAll();
}
