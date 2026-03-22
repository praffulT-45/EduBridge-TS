import { Tabs } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Home, Users, Brain, Calendar, Settings } from 'lucide-react-native';

export default function TeacherLayout() {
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
      <Tabs.Screen name="attendance" options={{ title: 'Attendance', tabBarIcon: ({ color }) => <Users size={22} color={color} /> }} />
      <Tabs.Screen name="mentor" options={{ title: 'Mentor', tabBarIcon: ({ color }) => <Brain size={22} color={color} /> }} />
      <Tabs.Screen name="schedule" options={{ title: 'Schedule', tabBarIcon: ({ color }) => <Calendar size={22} color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: ({ color }) => <Settings size={22} color={color} /> }} />
      {/* Hidden tabs */}
      <Tabs.Screen name="goals" options={{ href: null }} />
    </Tabs>
  );
}
