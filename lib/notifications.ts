// Notification placeholders
// These functions are integration points for a future realtime/async notification system (e.g. Pusher, WebSockets, Email).
// For now, they are no-ops so the rest of the application can call them without side effects.

export type NotificationPayload = {
  userId: string
  type: string
  message: string
  data?: Record<string, any>
}

export async function triggerNotification(payload: NotificationPayload): Promise<void> {
  // TODO: integrate with actual notification system
  // Example: await pusher.trigger(`user-${payload.userId}`, 'notification', payload)
  if (process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.log('[notify]', payload)
  }
}
