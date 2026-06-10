import { Stack } from 'expo-router';
import { Colors } from '@/constants/Colors';

export default function VeterinaireLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.bg } }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}