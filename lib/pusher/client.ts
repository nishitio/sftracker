/*
 Pusher client (browser) configuration with graceful fallback.
 Reads env vars:
 - NEXT_PUBLIC_PUSHER_KEY
 - NEXT_PUBLIC_PUSHER_CLUSTER
*/

export type Role = 'admin' | 'influencer';
export const NOTIFICATIONS_CHANNEL_PREFIX = 'notifications-role-';
export const EVENTS = {
  NEW: 'notifications:new',
  UNREAD_COUNT: 'notifications:unread_count',
  READ: 'notifications:read',
  BULK_READ: 'notifications:bulk_read',
} as const;

export type NotificationEvent = typeof EVENTS[keyof typeof EVENTS];

export interface PusherClientLike {
  subscribe: (channel: string) => { bind: (event: string, cb: (data: any) => void) => void; unsubscribe?: () => void };
}

function isBrowser() {
  return typeof window !== 'undefined';
}

function createNoopClient(): PusherClientLike {
  return {
    subscribe: (_channel: string) => ({
      bind: (_event: string, _cb: (data: any) => void) => undefined,
      unsubscribe: () => undefined,
    }),
  };
}

let cachedClient: PusherClientLike | null = null;

export function createPusherClient(): PusherClientLike {
  if (cachedClient) return cachedClient;
  const key = (isBrowser() ? (window as any).env?.NEXT_PUBLIC_PUSHER_KEY : process.env.NEXT_PUBLIC_PUSHER_KEY) || process.env.NEXT_PUBLIC_PUSHER_KEY;
  const cluster = (isBrowser() ? (window as any).env?.NEXT_PUBLIC_PUSHER_CLUSTER : process.env.NEXT_PUBLIC_PUSHER_CLUSTER) || process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

  if (!key || !cluster) {
    cachedClient = createNoopClient();
    return cachedClient;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Pusher = require('pusher-js');
    cachedClient = new Pusher(key, { cluster });
  } catch (err) {
    cachedClient = createNoopClient();
  }

  return cachedClient as PusherClientLike;
}

export function getRoleChannel(role: Role) {
  return `${NOTIFICATIONS_CHANNEL_PREFIX}${role}`;
}
