import { Tabs } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Home, Megaphone, Activity, Users, Settings } from 'lucide-react-native';

export default function AdminLayout() {
  const { colors } = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 60 },
      tabBarActiveTintColor: colors.brand_primary,
      tabBarInactiveTintColor: colors.text_tertiary,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: ({ color }) => <Home size={22} color={color} /> }} />
      <Tabs.Screen name="users" options={{ title: 'Users', tabBarIcon: ({ color }) => <Users size={22} color={color} /> }} />
      <Tabs.Screen name="announcements" options={{ title: 'Announce', tabBarIcon: ({ color }) => <Megaphone size={22} color={color} /> }} />
      <Tabs.Screen name="activities" options={{ title: 'Activities', tabBarIcon: ({ color }) => <Activity size={22} color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: ({ color }) => <Settings size={22} color={color} /> }} />
    </Tabs>
  );
}
