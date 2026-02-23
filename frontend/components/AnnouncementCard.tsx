import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { Megaphone, AlertCircle, Info, Calendar, Bus } from 'lucide-react-native';

interface Props {
  item: {
    ann_id: string;
    title: string;
    content: string;
    priority: string;
    category: string;
    author_name: string;
    created_at: string;
  };
  onPress?: () => void;
  testID?: string;
}

const categoryIcon = (cat: string, color: string, size = 16) => {
  switch (cat) {
    case 'fee': return <AlertCircle size={size} color={color} />;
    case 'event': return <Calendar size={size} color={color} />;
    case 'transport': return <Bus size={size} color={color} />;
    case 'academic': return <Info size={size} color={color} />;
    default: return <Megaphone size={size} color={color} />;
  }
};

const priorityColor = (p: string, colors: any) => {
  switch (p) {
    case 'urgent': return colors.error;
    case 'high': return colors.warning;
    default: return colors.info;
  }
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'Just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

export default function AnnouncementCard({ item, onPress, testID }: Props) {
  const { colors, radius } = useTheme();
  const accent = priorityColor(item.priority, colors);

  return (
    <TouchableOpacity testID={testID} onPress={onPress} activeOpacity={0.8}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg, borderLeftColor: accent }]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: accent + '18' }]}>
          {categoryIcon(item.category, accent)}
        </View>
        <View style={styles.meta}>
          <Text style={[styles.title, { color: colors.text_primary }]} numberOfLines={1}>{item.title}</Text>
          <Text style={[styles.sub, { color: colors.text_tertiary }]}>{item.author_name} · {timeAgo(item.created_at)}</Text>
        </View>
        {item.priority === 'urgent' && (
          <View style={[styles.badge, { backgroundColor: colors.error + '18' }]}>
            <Text style={[styles.badgeText, { color: colors.error }]}>URGENT</Text>
          </View>
        )}
      </View>
      <Text style={[styles.content, { color: colors.text_secondary }]} numberOfLines={2}>{item.content}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: 1, borderLeftWidth: 3, marginBottom: 10 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
  iconBox: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  meta: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600' },
  sub: { fontSize: 11, marginTop: 1 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  content: { fontSize: 13, lineHeight: 18 },
});
