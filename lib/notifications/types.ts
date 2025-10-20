import type { Role } from '../pusher/server';

export type NotificationID = string;

export interface NotificationRecord {
  id: NotificationID;
  role: Role; // recipient role bucket
  userId?: string | null; // optional recipient id if per-user targeting is needed
  title: string;
  body?: string;
  link?: string;
  metadata?: Record<string, any>;
  createdAt: string; // ISO string
  read: boolean;
  readAt?: string | null;
}

export interface CreateNotificationInput {
  role: Role;
  userId?: string | null;
  title: string;
  body?: string;
  link?: string;
  metadata?: Record<string, any>;
}

export interface ListNotificationsParams {
  role: Role;
  userId?: string | null;
  limit?: number; // default 20
  offset?: number; // default 0
}
