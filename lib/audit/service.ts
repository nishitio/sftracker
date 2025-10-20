import fs from 'node:fs';
import path from 'node:path';
import { createAuditLogSchema } from '../validation';

export interface AuditLogRecord {
  id: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, any>;
  ip?: string | null;
  createdAt: string; // ISO
}

const DEFAULT_DIR = path.join(process.cwd(), 'data');
const DEFAULT_FILE = path.join(DEFAULT_DIR, 'audit.json');

function ensureDirAndFile(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, JSON.stringify([], null, 2));
}

export function getStorePath(): string {
  const custom = process.env.AUDIT_STORE_PATH;
  const filePath = custom ? path.resolve(custom) : DEFAULT_FILE;
  ensureDirAndFile(filePath);
  return filePath;
}

function uuid(): string {
  if ((global as any).crypto?.randomUUID) return (global as any).crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function recordAudit(input: any): Promise<AuditLogRecord> {
  const parsed = createAuditLogSchema.parse(input);
  const now = new Date().toISOString();
  const record: AuditLogRecord = {
    id: uuid(),
    actorId: parsed.actorId ?? null,
    action: parsed.action,
    entityType: parsed.entityType,
    entityId: parsed.entityId,
    metadata: parsed.metadata,
    ip: parsed.ip ?? null,
    createdAt: now,
  };
  const filePath = getStorePath();
  const raw = await fs.promises.readFile(filePath, 'utf-8');
  const data = JSON.parse(raw) as AuditLogRecord[];
  data.push(record);
  await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2));
  return record;
}
