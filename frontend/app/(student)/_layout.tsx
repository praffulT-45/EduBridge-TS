import { Tabs } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { Home, BookOpen, Brain, Rss, Settings } from 'lucide-react-native';

export default function StudentLayout() {
  const { colors } = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 60 },
      tabBarActiveTintColor: colors.brand_primary,
      tabBarInactiveTintColor: colors.text_tertiary,
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color }) => <Home size={22} color={color} /> }} />
      <Tabs.Screen name="grades" options={{ title: 'Grades', tabBarIcon: ({ color }) => <BookOpen size={22} color={color} /> }} />
      <Tabs.Screen name="mentor" options={{ title: 'Mentor', tabBarIcon: ({ color }) => <Brain size={22} color={color} /> }} />
      <Tabs.Screen name="feed" options={{ title: 'Discover', tabBarIcon: ({ color }) => <Rss size={22} color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: ({ color }) => <Settings size={22} color={color} /> }} />
      {/* Hidden tabs — still accessible via navigation */}
      <Tabs.Screen name="schedule" options={{ href: null }} />
      <Tabs.Screen name="goals" options={{ href: null }} />
    </Tabs>
  );
}
