import { z } from 'zod';
import { objectId, notificationTypeEnum } from './shared';

export const createNotificationSchema = z.object({
  userId: objectId(),
  type: notificationTypeEnum,
  message: z.string().min(1).max(2000),
  data: z.record(z.any()).optional(),
});

export const markNotificationReadSchema = z.object({
  read: z.literal(true),
});

export const updateNotificationSchema = z.object({
  read: z.boolean().optional(),
  readAt: z.preprocess((val) => (val ? new Date(val as any) : val), z.date().nullable().optional()),
});
