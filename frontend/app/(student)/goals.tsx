import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import GoalCard from '../../components/GoalCard';
import { Target, CheckCircle } from 'lucide-react-native';

export default function StudentGoals() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'active' | 'completed' | 'all'>('active');
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  const load = () => {
    api.get('/api/goals', token!).then(setGoals).catch(() => {}).finally(() => setLoading(false));
  };

  const updateProgress = async (goalId: string, current: number) => {
    const options = [25, 50, 75, 100].filter((v) => v > current);
    if (options.length === 0) {
      Alert.alert('Goal Complete!', 'This goal is already at 100%');
      return;
    }
    Alert.alert('Update Progress', 'Set progress to:', [
      ...options.map((v) => ({ text: `${v}%`, onPress: async () => {
        setUpdating(goalId);
        try {
          await api.put(`/api/goals/${goalId}/progress`, { progress: v }, token!);
          load();
        } catch (e: any) {
          Alert.alert('Error', e.message);
        } finally {
          setUpdating(null);
        }
      }})),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const s = makeStyles(colors, spacing, radius);
  const filtered = goals.filter((g) => filter === 'all' ? true : g.status === filter);
  const activeCount = goals.filter((g) => g.status === 'active').length;
  const completedCount = goals.filter((g) => g.status === 'completed').length;

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>My Goals</Text>

        {/* Summary */}
        <View style={s.summaryRow}>
          <View style={[s.summaryCard, { backgroundColor: colors.brand_primary + '18', borderColor: colors.brand_primary + '30' }]}>
            <Target size={20} color={colors.brand_primary} />
            <Text style={[s.summaryNum, { color: colors.brand_primary }]}>{activeCount}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_secondary }]}>Active</Text>
          </View>
          <View style={[s.summaryCard, { backgroundColor: colors.success + '18', borderColor: colors.success + '30' }]}>
            <CheckCircle size={20} color={colors.success} />
            <Text style={[s.summaryNum, { color: colors.success }]}>{completedCount}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_secondary }]}>Completed</Text>
          </View>
        </View>

        {/* Filter tabs */}
        <View style={[s.tabs, { backgroundColor: colors.surface_highlight }]}>
          {(['active', 'completed', 'all'] as const).map((f) => (
            <TouchableOpacity key={f} testID={`filter-${f}`} style={[s.tab, filter === f && { backgroundColor: colors.brand_primary }]} onPress={() => setFilter(f)}>
              <Text style={[s.tabText, { color: filter === f ? colors.brand_contrast : colors.text_secondary }]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Goals list */}
        {loading ? (
          <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} />
        ) : filtered.length === 0 ? (
          <View style={s.empty}>
            <Target size={48} color={colors.text_tertiary} />
            <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No {filter} goals</Text>
          </View>
        ) : (
          filtered.map((goal) => (
            <View key={goal.goal_id}>
              <GoalCard goal={goal} testID={`goal-${goal.goal_id}`} />
              {goal.status === 'active' && (
                <TouchableOpacity testID={`update-${goal.goal_id}`} style={[s.updateBtn, { borderColor: colors.brand_primary }]} onPress={() => updateProgress(goal.goal_id, goal.progress)}>
                  {updating === goal.goal_id ? <ActivityIndicator size="small" color={colors.brand_primary} /> : <Text style={[s.updateText, { color: colors.brand_primary }]}>Update Progress</Text>}
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  summaryCard: { flex: 1, borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, alignItems: 'center', gap: 4 },
  summaryNum: { fontSize: 24, fontWeight: '800' },
  summaryLabel: { fontSize: 12, fontWeight: '500' },
  tabs: { flexDirection: 'row', borderRadius: radius.lg, padding: 4, marginBottom: spacing.lg },
  tab: { flex: 1, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3, gap: spacing.md },
  emptyText: { fontSize: 15 },
  updateBtn: { borderWidth: 1, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center', marginBottom: spacing.md, marginTop: -4 },
  updateText: { fontSize: 13, fontWeight: '600' },
});
