import { getPendingOutboxNative } from '@/data/sync/outbox.native';

export async function getPendingSyncCount(): Promise<number> {
  return getPendingOutboxNative().length;
}
