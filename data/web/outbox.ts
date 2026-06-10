import { webDb, nowIso } from './database';
import type { OutboxAction } from '../sync/outbox';

export async function recordOutboxWeb(
  action: OutboxAction,
  tableName: string,
  recordId: number | string,
  payload: unknown,
): Promise<void> {
  await webDb.sync_outbox.add({
    action,
    table_name: tableName,
    record_id: String(recordId),
    payload: JSON.stringify(payload),
    created_at: nowIso(),
    synced_at: null,
  });
}

export async function getPendingOutboxWeb() {
  return webDb.sync_outbox.filter(r => r.synced_at == null).toArray();
}

export async function markOutboxSyncedWeb(id: number): Promise<void> {
  await webDb.sync_outbox.update(id, { synced_at: nowIso() });
}
