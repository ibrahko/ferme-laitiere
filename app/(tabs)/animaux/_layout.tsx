import { Stack } from 'expo-router';
import { Colors } from '@/constants/Colors';

export default function AnimauxLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.bg } }}>
      <Stack.Screen name="index"   options={{ headerShown: false }} />
      <Stack.Screen name="nouveau" options={{ headerShown: false }} />
      <Stack.Screen name="[id]"    options={{ headerShown: false }} />
    </Stack>
  );
}