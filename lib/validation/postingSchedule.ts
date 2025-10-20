import { z } from 'zod';
import { objectId, postingPlatformEnum, postingStatusEnum, RoleContext } from './shared';
import { dateFromISO } from './shared';

const base = z.object({
  campaignId: objectId(),
  userId: objectId(),
  videoSubmissionId: objectId().optional(),
  platform: postingPlatformEnum,
  scheduledAt: dateFromISO(),
  status: postingStatusEnum.optional(),
  postUrl: z.string().url().optional(),
  notes: z.string().max(2000).optional(),
});

export function createPostingScheduleSchemaFor(ctx: RoleContext) {
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return base;
  return base.omit({ status: true });
}

export function updatePostingScheduleSchemaFor(ctx: RoleContext) {
  const u = z.object({
    videoSubmissionId: objectId().optional(),
    platform: postingPlatformEnum.optional(),
    scheduledAt: dateFromISO().optional(),
    status: postingStatusEnum.optional(),
    postUrl: z.string().url().optional(),
    notes: z.string().max(2000).optional(),
  });
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return u;
  return u.omit({ status: true });
}
