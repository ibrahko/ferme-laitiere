import { getDb } from '@/db/schema';
import type { OutboxAction } from '../sync/outbox';

export function recordOutboxNative(
  action: OutboxAction,
  tableName: string,
  recordId: number | string,
  payload: unknown,
): void {
  const db = getDb();
  db.runSync(
    `INSERT INTO sync_outbox (action, table_name, record_id, payload, created_at)
     VALUES (?, ?, ?, ?, datetime('now'))`,
    [action, tableName, String(recordId), JSON.stringify(payload)],
  );
}

export function getPendingOutboxNative() {
  return getDb().getAllSync(
    'SELECT * FROM sync_outbox WHERE synced_at IS NULL ORDER BY id ASC',
  );
}

export function markOutboxSyncedNative(id: number): void {
  getDb().runSync(
    "UPDATE sync_outbox SET synced_at = datetime('now') WHERE id = ?",
    [id],
  );
}
