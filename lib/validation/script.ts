import { z } from 'zod';
import { objectId, submissionStatusEnum, RoleContext } from './shared';

export const createScriptSubmissionBase = z.object({
  campaignId: objectId(),
  submittedById: objectId(),
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  status: submissionStatusEnum.optional(),
});

export function createScriptSubmissionSchemaFor(ctx: RoleContext) {
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return createScriptSubmissionBase;
  return createScriptSubmissionBase.omit({ status: true });
}

export function updateScriptSubmissionSchemaFor(ctx: RoleContext) {
  const base = z.object({
    title: z.string().min(1).max(200).optional(),
    content: z.string().min(1).optional(),
    status: submissionStatusEnum.optional(),
  });
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return base;
  // Influencer cannot self-approve; restrict to DRAFT/SUBMITTED via application logic
  return base.omit({ status: true });
}

export const createScriptCommentSchema = z.object({
  submissionId: objectId(),
  authorId: objectId(),
  content: z.string().min(1).max(5000),
});

export const updateScriptCommentSchema = z.object({
  content: z.string().min(1).max(5000),
});
