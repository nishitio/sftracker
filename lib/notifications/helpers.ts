import { createNotification } from './service';
import type { CreateNotificationInput } from './types';

export async function notifyScriptCreated(payload: { scriptId: string; byRole: 'admin' | 'influencer' }) {
  const base: CreateNotificationInput = {
    role: payload.byRole === 'admin' ? 'influencer' : 'admin',
    title: 'New script created',
    body: `Script ${payload.scriptId} was created by ${payload.byRole}`,
    metadata: { type: 'script', id: payload.scriptId, actorRole: payload.byRole },
  };
  return createNotification(base);
}

export async function notifyVideoUploaded(payload: { videoId: string; byRole: 'admin' | 'influencer' }) {
  const base: CreateNotificationInput = {
    role: payload.byRole === 'admin' ? 'influencer' : 'admin',
    title: 'New video uploaded',
    body: `Video ${payload.videoId} was uploaded by ${payload.byRole}`,
    metadata: { type: 'video', id: payload.videoId, actorRole: payload.byRole },
  };
  return createNotification(base);
}

export async function notifyPostingScheduled(payload: { scheduleId: string; byRole: 'admin' | 'influencer' }) {
  const base: CreateNotificationInput = {
    role: payload.byRole === 'admin' ? 'influencer' : 'admin',
    title: 'Posting scheduled',
    body: `Schedule ${payload.scheduleId} created by ${payload.byRole}`,
    metadata: { type: 'schedule', id: payload.scheduleId, actorRole: payload.byRole },
  };
  return createNotification(base);
}
