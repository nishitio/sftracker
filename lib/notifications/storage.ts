import fs from 'node:fs';
import path from 'node:path';
import type { NotificationRecord } from './types';

const DEFAULT_DIR = path.join(process.cwd(), 'data');
const DEFAULT_FILE = path.join(DEFAULT_DIR, 'notifications.json');

function ensureDirAndFile(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, JSON.stringify([], null, 2));
}

export function getStorePath(): string {
  const custom = process.env.NOTIFICATION_STORE_PATH;
  const filePath = custom ? path.resolve(custom) : DEFAULT_FILE;
  ensureDirAndFile(filePath);
  return filePath;
}

export async function readAll(): Promise<NotificationRecord[]> {
  const filePath = getStorePath();
  const raw = await fs.promises.readFile(filePath, 'utf-8');
  const data = JSON.parse(raw) as NotificationRecord[];
  // sort newest first
  data.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  return data;
}

async function writeAll(records: NotificationRecord[]): Promise<void> {
  const filePath = getStorePath();
  const tmp = `${filePath}.tmp`;
  await fs.promises.writeFile(tmp, JSON.stringify(records, null, 2));
  await fs.promises.rename(tmp, filePath);
}

export async function append(record: NotificationRecord): Promise<void> {
  const all = await readAll();
  all.unshift(record); // keep newest first
  await writeAll(all);
}

export async function replaceById(id: string, update: Partial<NotificationRecord>): Promise<NotificationRecord | null> {
  const all = await readAll();
  const idx = all.findIndex((n) => n.id === id);
  if (idx === -1) return null;
  const next = { ...all[idx], ...update } as NotificationRecord;
  all[idx] = next;
  await writeAll(all);
  return next;
}

export async function bulkUpdate(predicate: (n: NotificationRecord) => boolean, update: Partial<NotificationRecord>): Promise<number> {
  const all = await readAll();
  let count = 0;
  for (let i = 0; i < all.length; i++) {
    if (predicate(all[i])) {
      all[i] = { ...all[i], ...update } as NotificationRecord;
      count++;
    }
  }
  await writeAll(all);
  return count;
}
