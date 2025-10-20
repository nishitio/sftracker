import { z } from 'zod';

export const objectId = () =>
  z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/i, { message: 'Invalid ObjectId' });

export const dateFromISO = () => z.preprocess((val) => {
  if (typeof val === 'string' || val instanceof Date) {
    const d = new Date(val as any);
    if (!isNaN(d.getTime())) return d;
  }
  return val;
}, z.date());

export const userRoleEnum = z.enum(['ADMIN', 'MANAGER', 'INFLUENCER']);
export type UserRole = z.infer<typeof userRoleEnum>;

export const campaignStatusEnum = z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED']);
export const campaignMemberRoleEnum = z.enum(['MANAGER', 'CREATOR']);
export const membershipStatusEnum = z.enum(['INVITED', 'ACCEPTED', 'DECLINED', 'REMOVED']);
export const submissionStatusEnum = z.enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED']);
export const postingPlatformEnum = z.enum(['YOUTUBE', 'TIKTOK', 'INSTAGRAM', 'TWITTER', 'OTHER']);
export const postingStatusEnum = z.enum(['SCHEDULED', 'POSTED', 'MISSED', 'CANCELLED']);
export const notificationTypeEnum = z.enum(['CAMPAIGN_INVITE', 'SCRIPT_FEEDBACK', 'VIDEO_FEEDBACK', 'SCHEDULE_REMINDER', 'SYSTEM']);

export type RoleContext = {
  role: UserRole;
};
