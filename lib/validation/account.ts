import { z } from 'zod';
import { objectId } from './shared';

export const createAccountSchema = z.object({
  userId: objectId(),
  type: z.string().min(1),
  provider: z.string().min(1),
  providerAccountId: z.string().min(1),
  refresh_token: z.string().optional(),
  access_token: z.string().optional(),
  expires_at: z.number().int().optional(),
  token_type: z.string().optional(),
  scope: z.string().optional(),
  id_token: z.string().optional(),
  session_state: z.string().optional(),
});

export const updateAccountSchema = z.object({
  type: z.string().min(1).optional(),
  provider: z.string().min(1).optional(),
  providerAccountId: z.string().min(1).optional(),
  refresh_token: z.string().optional(),
  access_token: z.string().optional(),
  expires_at: z.number().int().optional(),
  token_type: z.string().optional(),
  scope: z.string().optional(),
  id_token: z.string().optional(),
  session_state: z.string().optional(),
});
