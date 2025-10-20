import fs from 'node:fs';
import path from 'node:path';
import type { PostingScheduleRecord } from './types';

const DEFAULT_DIR = path.join(process.cwd(), 'data');
const DEFAULT_FILE = path.join(DEFAULT_DIR, 'schedules.json');

function ensureDirAndFile(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, JSON.stringify([], null, 2));
}

export function getStorePath(): string {
  const custom = process.env.SCHEDULE_STORE_PATH;
  const filePath = custom ? path.resolve(custom) : DEFAULT_FILE;
  ensureDirAndFile(filePath);
  return filePath;
}

export async function readAll(): Promise<PostingScheduleRecord[]> {
  const filePath = getStorePath();
  const raw = await fs.promises.readFile(filePath, 'utf-8');
  const data = JSON.parse(raw) as PostingScheduleRecord[];
  // sort by scheduledAt ascending
  data.sort((a, b) => (a.scheduledAt < b.scheduledAt ? -1 : a.scheduledAt > b.scheduledAt ? 1 : 0));
  return data;
}

async function writeAll(records: PostingScheduleRecord[]): Promise<void> {
  const filePath = getStorePath();
  const tmp = `${filePath}.tmp`;
  await fs.promises.writeFile(tmp, JSON.stringify(records, null, 2));
  await fs.promises.rename(tmp, filePath);
}

export async function append(record: PostingScheduleRecord): Promise<void> {
  const all = await readAll();
  all.push(record);
  await writeAll(all);
}

export async function replaceById(id: string, update: Partial<PostingScheduleRecord>): Promise<PostingScheduleRecord | null> {
  const all = await readAll();
  const idx = all.findIndex((n) => n.id === id);
  if (idx === -1) return null;
  const next = { ...all[idx], ...update } as PostingScheduleRecord;
  all[idx] = next;
  await writeAll(all);
  return next;
}

export async function bulkUpdate(predicate: (n: PostingScheduleRecord) => boolean, update: Partial<PostingScheduleRecord>): Promise<number> {
  const all = await readAll();
  let count = 0;
  for (let i = 0; i < all.length; i++) {
    if (predicate(all[i])) {
      all[i] = { ...all[i], ...update } as PostingScheduleRecord;
      count++;
    }
  }
  await writeAll(all);
  return count;
}

export async function filter(params: { userId?: string; campaignId?: string; limit?: number; offset?: number }): Promise<{ items: PostingScheduleRecord[]; total: number }> {
  const limit = params.limit ?? 50;
  const offset = params.offset ?? 0;
  const all = await readAll();
  const filtered = all.filter((n) => (params.userId ? n.userId === params.userId : true) && (params.campaignId ? n.campaignId === params.campaignId : true));
  const items = filtered.slice(offset, offset + limit);
  return { items, total: filtered.length };
}
