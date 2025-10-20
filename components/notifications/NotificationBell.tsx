import React, { useEffect, useMemo, useState } from 'react';
import { createPusherClient, EVENTS, getRoleChannel, type Role } from '../../lib/pusher/client';

export type UINotification = {
  id: string;
  title: string;
  body?: string;
  createdAt: string;
  read?: boolean;
  link?: string;
};

export interface NotificationBellProps {
  role: Role;
  // Fetch initial notifications
  fetchNotifications?: () => Promise<{ items: UINotification[]; total: number; unread: number }>;
  // Mark one as read
  markAsRead?: (id: string) => Promise<void>;
}

export function NotificationBell({ role, fetchNotifications, markAsRead }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<UINotification[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (fetchNotifications) {
        try {
          const res = await fetchNotifications();
          if (!active) return;
          setItems(res.items);
          setUnread(res.unread);
        } catch {}
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchNotifications]);

  useEffect(() => {
    const client = createPusherClient() as any;
    const channel = client.subscribe(getRoleChannel(role));
    channel.bind(EVENTS.NEW, (n: UINotification) => {
      setItems((prev) => [n, ...prev]);
      setUnread((c) => c + 1);
    });
    channel.bind(EVENTS.UNREAD_COUNT, (payload: { count: number }) => {
      setUnread(payload.count);
    });
    channel.bind(EVENTS.READ, (payload: { id: string }) => {
      setItems((prev) => prev.map((x) => (x.id === payload.id ? { ...x, read: true } : x)));
    });
    return () => {
      try { channel.unsubscribe?.(); } catch {}
    };
  }, [role]);

  const toggle = () => setOpen((v) => !v);

  const onMarkAsRead = async (id: string) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, read: true } : x)));
    setUnread((c) => (c > 0 ? c - 1 : 0));
    try { await markAsRead?.(id); } catch {}
  };

  const displayCount = useMemo(() => (unread > 99 ? '99+' : unread), [unread]);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button onClick={toggle} aria-label="Notifications" style={{ position: 'relative' }}>
        <span role="img" aria-label="bell">🔔</span>
        {unread > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -6,
              right: -6,
              background: 'red',
              color: 'white',
              borderRadius: 12,
              padding: '0 6px',
              fontSize: 12,
              lineHeight: '18px',
              minWidth: 18,
              textAlign: 'center',
            }}
          >
            {displayCount}
          </span>
        )}
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '120%',
            width: 320,
            maxHeight: 400,
            overflowY: 'auto',
            border: '1px solid #ddd',
            background: 'white',
            borderRadius: 8,
            boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
            zIndex: 1000,
          }}
        >
          <div style={{ padding: 12, borderBottom: '1px solid #eee', fontWeight: 600 }}>Notifications</div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items.map((n) => (
              <li key={n.id} style={{ padding: 12, borderBottom: '1px solid #f3f3f3', background: n.read ? '#fafafa' : 'white' }}>
                <div style={{ fontWeight: 600 }}>{n.title}</div>
                {n.body && <div style={{ color: '#666', fontSize: 13 }}>{n.body}</div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                  <small style={{ color: '#999' }}>{new Date(n.createdAt).toLocaleString()}</small>
                  {!n.read && (
                    <button onClick={() => onMarkAsRead(n.id)} style={{ fontSize: 12 }}>Mark read</button>
                  )}
                </div>
              </li>
            ))}
            {items.length === 0 && <li style={{ padding: 12, color: '#666' }}>No notifications</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
