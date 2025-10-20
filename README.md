Integrate Pusher Channels and persistent notification system

This repository contains a minimal, framework-agnostic implementation of a realtime notification system backed by Pusher Channels with a persistent JSON store and a simple React UI component.

Folders
- lib/pusher/server.ts: Pusher server SDK configuration and helpers, with a file-backed queue fallback if Pusher is not configured or temporarily unavailable
- lib/pusher/client.ts: Pusher client (browser) configuration and helpers
- lib/notifications/types.ts: Types used by the notification system
- lib/notifications/storage.ts: File-based JSON storage helpers for persistence
- lib/notifications/service.ts: Notification service that records notifications, maintains unread counts, and emits realtime events to role-specific channels
- lib/notifications/helpers.ts: Convenience functions to notify common workflows (script, video, posting schedule)
- components/notifications/NotificationBell.tsx: A drop-in React UI component that shows a bell with unread badge and a dropdown list; supports optimistic mark-as-read and consumes Pusher events in realtime

Environment variables
Server-side (used by lib/pusher/server.ts)
- PUSHER_APP_ID
- PUSHER_KEY
- PUSHER_SECRET
- PUSHER_CLUSTER
- PUSHER_USE_TLS (optional, default true)

Client-side (used by lib/pusher/client.ts)
- NEXT_PUBLIC_PUSHER_KEY
- NEXT_PUBLIC_PUSHER_CLUSTER

Persistence
- By default, notifications persist to data/notifications.json relative to the project root. Override with NOTIFICATION_STORE_PATH.

Events and channels
- Channels are role-specific: notifications-role-admin and notifications-role-influencer
- Events:
  - notifications:new: emitted when a new notification is created
  - notifications:unread_count: emitted when unread count changes
  - notifications:read: emitted when a single notification is marked as read
  - notifications:bulk_read: emitted when multiple notifications are marked as read

Usage examples

Server (create a notification)
import { createNotification, listNotifications, markAsReadById, markAllAsRead } from './lib/notifications/service';

await createNotification({ role: 'admin', title: 'A new thing happened', body: 'Details go here' });

const page = await listNotifications({ role: 'admin', limit: 20, offset: 0 });

Client (React)
import NotificationBell from './components/notifications/NotificationBell';

function Header() {
  return (
    <NotificationBell
      role="admin"
      fetchNotifications={async () => ({ items: [], total: 0, unread: 0 })}
      markAsRead={async (id) => { /* call your API endpoint to mark read */ }}
    />
  );
}

Queue fallback
- If Pusher is not configured, server events are queued into data/pusher-queue.json to be flushed later via flushQueuedEvents() from lib/pusher/server.

Notes
- This implementation is framework-agnostic and can be wired into Next.js or any Node server.
- The UI component is plain React and is provided as a reference implementation to satisfy the acceptance criteria.
