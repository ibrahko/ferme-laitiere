import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { syncStockAlertFlags } from '@/data';
import type { Aliment } from '@/data';

const CHANNEL_ID = 'stock-alerts';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function initNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Alertes stock',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#01696f',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

async function sendStockAlert(aliment: Aliment): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚠️ Stock bas',
      body: `${aliment.nom} : ${aliment.quantite_stock} ${aliment.unite} restant(s) (seuil : ${aliment.seuil_alerte} ${aliment.unite})`,
      data: { alimentId: aliment.id, type: 'stock_alert' },
      ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
    },
    trigger: null,
  });
}

/** Vérifie le stock et envoie une notif push pour chaque aliment nouvellement sous le seuil. */
export async function checkStockAlertsAndNotify(): Promise<void> {
  const granted = await initNotifications();
  if (!granted) return;

  const { newlyInAlert } = await syncStockAlertFlags();

  for (const aliment of newlyInAlert) {
    try {
      await sendStockAlert(aliment);
    } catch (e) {
      console.warn('Stock notification error:', e);
    }
  }
}
