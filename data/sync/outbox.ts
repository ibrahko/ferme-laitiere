import { Platform } from 'react-native';
import type { SyncOutboxEntry } from '../models';

export type OutboxAction = SyncOutboxEntry['action'];

/** Enregistre une opération en attente de synchronisation cloud (Phase 3). */
export async function recordOutbox(
  action: OutboxAction,
  tableName: string,
  recordId: number | string,
  payload: unknown,
): Promise<void> {
  if (Platform.OS === 'web') {
    const { recordOutboxWeb } = await import('../web/outbox');
    await recordOutboxWeb(action, tableName, recordId, payload);
    return;
  }
  const { recordOutboxNative } = await import('./outbox.native');
  recordOutboxNative(action, tableName, recordId, payload);
}
