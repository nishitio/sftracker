import { z } from 'zod';
import { objectId, submissionStatusEnum, RoleContext } from './shared';

export const createVideoSubmissionBase = z.object({
  campaignId: objectId(),
  scriptSubmissionId: objectId().optional(),
  submittedById: objectId(),
  videoUrl: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  status: submissionStatusEnum.optional(),
  reviewNotes: z.string().max(5000).optional(),
});

export function createVideoSubmissionSchemaFor(ctx: RoleContext) {
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return createVideoSubmissionBase;
  return createVideoSubmissionBase.omit({ status: true, reviewNotes: true });
}

export function updateVideoSubmissionSchemaFor(ctx: RoleContext) {
  const base = z.object({
    videoUrl: z.string().url().optional(),
    thumbnailUrl: z.string().url().optional(),
    status: submissionStatusEnum.optional(),
    reviewNotes: z.string().max(5000).optional(),
  });
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return base;
  return base.omit({ status: true, reviewNotes: true });
}

export const createVideoCommentSchema = z.object({
  videoSubmissionId: objectId(),
  authorId: objectId(),
  content: z.string().min(1).max(5000),
});

export const updateVideoCommentSchema = z.object({
  content: z.string().min(1).max(5000),
});
