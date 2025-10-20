export type PostingPlatform = 'YOUTUBE' | 'TIKTOK' | 'INSTAGRAM' | 'TWITTER' | 'OTHER';
export type PostingStatus = 'SCHEDULED' | 'POSTED' | 'MISSED' | 'CANCELLED';
export interface PostingScheduleRecord {
  id: string;
  campaignId: string;
  userId: string;
  videoSubmissionId?: string | null;
  platform: PostingPlatform;
  scheduledAt: string; // ISO string
  status: PostingStatus;
  postUrl?: string;
  notes?: string;
  acknowledgedAt?: string | null;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}
export interface CreatePostingScheduleInput {
  campaignId: string;
  userId: string;
  videoSubmissionId?: string | null;
  platform: PostingPlatform;
  scheduledAt: string | Date;
  status?: PostingStatus;
  postUrl?: string;
  notes?: string;
}
export interface UpdatePostingScheduleInput {
  videoSubmissionId?: string | null;
  platform?: PostingPlatform;
  scheduledAt?: string | Date;
  status?: PostingStatus;
  postUrl?: string;
  notes?: string;
}
export interface ListSchedulesParams {
  userId?: string;
  campaignId?: string;
  limit?: number;
  offset?: number;
}
