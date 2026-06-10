import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#01696f' }}>
      <Tabs.Screen name="animaux" options={{
        title: 'Animaux',
        tabBarIcon: ({ color }) => <Ionicons name="paw" color={color} size={24} />
      }} />
      <Tabs.Screen name="production" options={{
        title: 'Production',
        tabBarIcon: ({ color }) => <Ionicons name="water" color={color} size={24} />
      }} />
      <Tabs.Screen name="veterinaire" options={{
        title: 'Santé',
        tabBarIcon: ({ color }) => <Ionicons name="medical" color={color} size={24} />
      }} />
      <Tabs.Screen name="stock" options={{
        title: 'Stock',
        tabBarIcon: ({ color }) => <Ionicons name="cube" color={color} size={24} />
      }} />
      <Tabs.Screen name="gestations" options={{
        title: 'Gestations',
        tabBarIcon: ({ color }) => <Ionicons name="heart" color={color} size={24} />
      }} />
    </Tabs>
  );
}