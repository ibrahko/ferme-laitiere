import { getPendingOutboxWeb } from '@/data/web/outbox';

export async function getPendingSyncCount(): Promise<number> {
  return (await getPendingOutboxWeb()).length;
}
