import { z } from 'zod';
import { objectId, userRoleEnum, RoleContext } from './shared';

export const createUserBase = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120).optional(),
  imageUrl: z.string().url().optional(),
  roles: z.array(userRoleEnum).nonempty().default(['INFLUENCER']).optional(),
});

export const updateUserBase = z.object({
  email: z.string().email().optional(),
  name: z.string().min(1).max(120).optional(),
  imageUrl: z.string().url().optional(),
  roles: z.array(userRoleEnum).nonempty().optional(),
});

// Enforce role-based restrictions via helper functions
export function createUserSchemaFor(ctx: RoleContext) {
  if (ctx.role !== 'ADMIN') {
    return createUserBase.omit({ roles: true });
  }
  return createUserBase;
}

export function updateUserSchemaFor(ctx: RoleContext) {
  if (ctx.role !== 'ADMIN') {
    return updateUserBase.omit({ roles: true });
  }
  return updateUserBase;
}

export const userIdParam = z.object({ id: objectId() });
