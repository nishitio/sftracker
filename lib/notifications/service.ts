import crypto from 'node:crypto';
import { emitToRole, EVENTS, type Role } from '../pusher/server';
import type { CreateNotificationInput, ListNotificationsParams, NotificationRecord } from './types';
import { append, bulkUpdate, readAll, replaceById } from './storage';

function uuid(): string {
  if ((crypto as any).randomUUID) return (crypto as any).randomUUID();
  return ([1e7] as any +-1e3 +-4e3 +-8e3 +-1e11).replace(/[018]/g, (c: any) =>
    (c ^ (crypto.randomBytes(1)[0] & (15 >> (c / 4)))).toString(16)
  );
}

export async function createNotification(input: CreateNotificationInput): Promise<NotificationRecord> {
  const record: NotificationRecord = {
    id: uuid(),
    role: input.role,
    userId: input.userId ?? null,
    title: input.title,
    body: input.body,
    link: input.link,
    metadata: input.metadata,
    createdAt: new Date().toISOString(),
    read: false,
  };

  await append(record);

  await emitToRole(input.role, EVENTS.NEW, record);
  const count = await getUnreadCount(input.role, input.userId ?? null);
  await emitToRole(input.role, EVENTS.UNREAD_COUNT, { count, role: input.role, userId: input.userId ?? null });

  return record;
}

export async function listNotifications(params: ListNotificationsParams): Promise<{ items: NotificationRecord[]; total: number; unread: number }> {
  const limit = params.limit ?? 20;
  const offset = params.offset ?? 0;
  const all = await readAll();
  const filtered = all.filter((n) => n.role === params.role && (params.userId ? n.userId === params.userId : true));
  const items = filtered.slice(offset, offset + limit);
  const unread = filtered.filter((n) => !n.read).length;
  return { items, total: filtered.length, unread };
}

export async function getUnreadCount(role: Role, userId?: string | null): Promise<number> {
  const all = await readAll();
  return all.filter((n) => n.role === role && (userId ? n.userId === userId : true) && !n.read).length;
}

export async function markAsReadById(id: string, role: Role, userId?: string | null): Promise<NotificationRecord | null> {
  const updated = await replaceById(id, { read: true, readAt: new Date().toISOString() });
  if (!updated) return null;
  if (updated.role !== role) return updated; // ignore role mismatch in counting
  const count = await getUnreadCount(role, userId ?? updated.userId ?? null);
  await emitToRole(role, EVENTS.READ, { id });
  await emitToRole(role, EVENTS.UNREAD_COUNT, { count, role, userId: userId ?? updated.userId ?? null });
  return updated;
}

export async function markAllAsRead(role: Role, userId?: string | null): Promise<number> {
  const updatedCount = await bulkUpdate(
    (n) => n.role === role && (userId ? n.userId === userId : true) && !n.read,
    { read: true, readAt: new Date().toISOString() }
  );
  const count = await getUnreadCount(role, userId ?? null);
  await emitToRole(role, EVENTS.BULK_READ, { role, userId: userId ?? null });
  await emitToRole(role, EVENTS.UNREAD_COUNT, { count, role, userId: userId ?? null });
  return updatedCount;
}
