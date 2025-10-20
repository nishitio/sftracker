import { z } from 'zod';
import { objectId } from './shared';

export const createAuditLogSchema = z.object({
  actorId: objectId().optional(),
  action: z.string().min(1).max(200),
  entityType: z.string().min(1).max(100),
  entityId: z.string().min(1),
  metadata: z.record(z.any()).optional(),
  ip: z.string().ip({ version: 'v4' }).or(z.string().ip({ version: 'v6' })).optional(),
});
