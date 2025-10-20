import { z } from 'zod';
import { objectId, campaignMemberRoleEnum, membershipStatusEnum, RoleContext } from './shared';

const base = z.object({
  campaignId: objectId(),
  userId: objectId(),
  role: campaignMemberRoleEnum,
  status: membershipStatusEnum.optional(),
  notes: z.string().max(2000).optional(),
});

export function createMembershipSchemaFor(ctx: RoleContext) {
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return base;
  return base.omit({ role: true, status: true });
}

export function updateMembershipSchemaFor(ctx: RoleContext) {
  const schema = z.object({
    role: campaignMemberRoleEnum.optional(),
    status: membershipStatusEnum.optional(),
    notes: z.string().max(2000).optional(),
  });
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') return schema;
  return schema.omit({ role: true, status: true });
}
