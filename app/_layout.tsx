import { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { initDataStore } from '../data';
import { checkStockAlertsAndNotify } from '@/services/notifications';
import { runSync } from '@/services/sync';
import { useSync } from '@/hooks/useSync';

function hideSplash() {
  SplashScreen.hideAsync().catch(() => {});
}

setTimeout(hideSplash, 1500);
setTimeout(hideSplash, 3000);

export default function RootLayout() {
  const ready = useRef(false);
  useSync();

  useFonts({
    'Nunito-Regular':   Nunito_400Regular,
    'Nunito-SemiBold':  Nunito_600SemiBold,
    'Nunito-Bold':      Nunito_700Bold,
    'Nunito-ExtraBold': Nunito_800ExtraBold,
    'Inter-Regular':    Inter_400Regular,
    'Inter-Medium':     Inter_500Medium,
    'Inter-SemiBold':   Inter_600SemiBold,
    'Inter-Bold':       Inter_700Bold,
  });

  useEffect(() => {
    if (ready.current) return;
    ready.current = true;

    (async () => {
      try {
        await initDataStore();
      } catch (e) {
        console.error('DB init error:', e);
      } finally {
        hideSplash();
      }
      checkStockAlertsAndNotify().catch(() => {});
      runSync().catch(() => {});
    })();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
