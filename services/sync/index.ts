import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { getPendingSyncCount } from './getPendingCount';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export { getPendingSyncCount };

export async function isOnline(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  }
  const state = await NetInfo.fetch();
  return state.isConnected === true && state.isInternetReachable !== false;
}

/** Phase 3 : synchronisation cloud Supabase (stub en attendant le backend). */
export async function runSync(): Promise<SyncStatus> {
  const online = await isOnline();
  if (!online) return 'offline';

  const hasBackend = !!process.env.EXPO_PUBLIC_SUPABASE_URL;
  if (!hasBackend) return 'synced';

  // TODO Phase 2/3 : push outbox → Supabase, pull changements
  return 'synced';
}
