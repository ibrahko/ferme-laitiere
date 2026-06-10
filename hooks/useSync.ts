import { useCallback, useEffect, useState } from 'react';
import { Platform, AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { getPendingSyncCount, runSync, type SyncStatus } from '@/services/sync';

export function useSync() {
  const [status, setStatus] = useState<SyncStatus>('idle');
  const [pending, setPending] = useState(0);

  const refresh = useCallback(async () => {
    setPending(await getPendingSyncCount());
    const result = await runSync();
    setStatus(result);
    setPending(await getPendingSyncCount());
  }, []);

  useEffect(() => {
    refresh();

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onOnline = () => { refresh(); };
      window.addEventListener('online', onOnline);
      return () => window.removeEventListener('online', onOnline);
    }

    const sub = NetInfo.addEventListener(() => { refresh(); });
    const appSub = AppState.addEventListener('change', s => {
      if (s === 'active') refresh();
    });
    return () => {
      sub();
      appSub.remove();
    };
  }, [refresh]);

  return { status, pending, refresh };
}
