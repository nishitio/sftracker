/*
 Pusher server client configuration with graceful fallback.
 Reads env vars:
 - PUSHER_APP_ID
 - PUSHER_KEY
 - PUSHER_SECRET
 - PUSHER_CLUSTER
 Optionally:
 - PUSHER_USE_TLS (default true)

 Exposes helpers to emit to role channels and common event names.
*/

import path from 'node:path';
import fs from 'node:fs';

export type Role = 'admin' | 'influencer';

export const NOTIFICATIONS_CHANNEL_PREFIX = 'notifications-role-';
export const EVENTS = {
  NEW: 'notifications:new',
  UNREAD_COUNT: 'notifications:unread_count',
  READ: 'notifications:read',
  BULK_READ: 'notifications:bulk_read',
} as const;

export type NotificationEvent = typeof EVENTS[keyof typeof EVENTS];

export interface PusherLike {
  trigger: (channel: string | string[], eventName: string, data: any) => Promise<any> | void;
}

function isPusherConfigured() {
  return Boolean(
    process.env.PUSHER_APP_ID &&
      process.env.PUSHER_KEY &&
      process.env.PUSHER_SECRET &&
      process.env.PUSHER_CLUSTER
  );
}

function createNoopPusher(): PusherLike {
  return {
    trigger: async (_channel: string | string[], _eventName: string, _data: any) => {
      // No-op in environments where Pusher isn't configured
      return Promise.resolve();
    },
  };
}

let cachedPusher: PusherLike | null = null;

export function getServerPusher(): PusherLike {
  if (cachedPusher) return cachedPusher;

  if (!isPusherConfigured()) {
    cachedPusher = createNoopPusher();
    return cachedPusher;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Pusher = require('pusher');
    cachedPusher = new Pusher({
      appId: process.env.PUSHER_APP_ID,
      key: process.env.PUSHER_KEY,
      secret: process.env.PUSHER_SECRET,
      cluster: process.env.PUSHER_CLUSTER,
      useTLS: String(process.env.PUSHER_USE_TLS || 'true') !== 'false',
    });
  } catch (err) {
    // If the dependency isn't installed, provide a noop to avoid runtime crashes
    cachedPusher = createNoopPusher();
  }

  return cachedPusher as PusherLike;
}

export function getRoleChannel(role: Role) {
  return `${NOTIFICATIONS_CHANNEL_PREFIX}${role}`;
}

export async function emitToRole(
  role: Role,
  event: NotificationEvent,
  data: any
): Promise<void> {
  const pusher = getServerPusher();
  const channel = getRoleChannel(role);
  try {
    await Promise.resolve(pusher.trigger(channel, event, data));
  } catch (err) {
    // Queue fallback: write to a file so a background job can re-emit later
    queueEvent({ channel, event, data, at: new Date().toISOString() });
  }
}

// Very simple file-based queue as a fallback when Pusher is unavailable
const QUEUE_FILE = process.env.PUSHER_QUEUE_FILE || path.join(process.cwd(), 'data', 'pusher-queue.json');

function ensureDirExists(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function queueEvent(payload: { channel: string; event: string; data: any; at: string }) {
  try {
    ensureDirExists(QUEUE_FILE);
    const existing = fs.existsSync(QUEUE_FILE)
      ? JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf-8'))
      : [];
    existing.push(payload);
    fs.writeFileSync(QUEUE_FILE, JSON.stringify(existing, null, 2));
  } catch (e) {
    // swallow errors
  }
}

export async function flushQueuedEvents(): Promise<number> {
  if (!fs.existsSync(QUEUE_FILE)) return 0;
  if (!isPusherConfigured()) return 0;
  let events: Array<{ channel: string; event: string; data: any; at: string }> = [];
  try {
    events = JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf-8')) || [];
  } catch {
    return 0;
  }
  if (!events.length) return 0;
  const pusher = getServerPusher();
  let sent = 0;
  for (const e of events) {
    try {
      await Promise.resolve(pusher.trigger(e.channel, e.event, e.data));
      sent++;
    } catch {
      // stop on first failure to avoid thrashing
      break;
    }
  }
  if (sent) {
    try {
      const remaining = events.slice(sent);
      if (remaining.length) {
        fs.writeFileSync(QUEUE_FILE, JSON.stringify(remaining, null, 2));
      } else {
        fs.unlinkSync(QUEUE_FILE);
      }
    } catch {}
  }
  return sent;
}
