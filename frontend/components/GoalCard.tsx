import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { Target, BookOpen, Users } from 'lucide-react-native';
import ProgressBar from './ProgressBar';

interface Props {
  goal: {
    goal_id: string;
    title: string;
    description: string;
    category: string;
    progress: number;
    target_date: string;
    teacher_name?: string;
    status: string;
  };
  testID?: string;
}

const catColor = (cat: string, colors: any) => {
  switch (cat) {
    case 'academic': return colors.info;
    case 'behavioral': return colors.warning;
    case 'social': return colors.success;
    default: return colors.brand_primary;
  }
};

const catIcon = (cat: string, color: string) => {
  switch (cat) {
    case 'academic': return <BookOpen size={14} color={color} />;
    case 'social': return <Users size={14} color={color} />;
    default: return <Target size={14} color={color} />;
  }
};

export default function GoalCard({ goal, testID }: Props) {
  const { colors, radius } = useTheme();
  const accent = catColor(goal.category, colors);

  return (
    <View testID={testID} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: accent + '18' }]}>{catIcon(goal.category, accent)}</View>
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text_primary }]} numberOfLines={1}>{goal.title}</Text>
          {goal.teacher_name && <Text style={[styles.teacher, { color: colors.text_tertiary }]}>By {goal.teacher_name}</Text>}
        </View>
        <Text style={[styles.pct, { color: accent }]}>{goal.progress}%</Text>
      </View>
      <Text style={[styles.desc, { color: colors.text_secondary }]} numberOfLines={2}>{goal.description}</Text>
      <View style={{ marginTop: 10 }}>
        <ProgressBar progress={goal.progress} color={accent} height={6} />
      </View>
      <View style={styles.footer}>
        <View style={[styles.badge, { backgroundColor: accent + '18' }]}>
          <Text style={[styles.badgeText, { color: accent }]}>{goal.category}</Text>
        </View>
        <Text style={[styles.date, { color: colors.text_tertiary }]}>Due {goal.target_date}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: 1, marginBottom: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  iconBox: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  titleBlock: { flex: 1 },
  title: { fontSize: 14, fontWeight: '600' },
  teacher: { fontSize: 11, marginTop: 1 },
  pct: { fontSize: 16, fontWeight: '700' },
  desc: { fontSize: 12, lineHeight: 17 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  date: { fontSize: 11 },
});
