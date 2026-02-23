import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import StatCard from '../../components/StatCard';
import AnnouncementCard from '../../components/AnnouncementCard';
import GoalCard from '../../components/GoalCard';
import ProgressBar from '../../components/ProgressBar';
import { BookOpen, UserCheck, Target, Calendar, ChevronRight } from 'lucide-react-native';

export default function StudentDashboard() {
  const { colors, spacing, radius } = useTheme();
  const { user, school, token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = async () => {
    try {
      const d = await api.get('/api/dashboard/student', token!);
      setData(d);
    } catch {}
    setLoading(false);
    setRefresh(false);
  };

  useEffect(() => { load(); }, []);

  const s = makeStyles(colors, spacing, radius);
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) return (
    <SafeAreaView style={s.safe}><View style={s.center}><Text style={[s.loadText, { color: colors.text_tertiary }]}>Loading dashboard...</Text></View></SafeAreaView>
  );

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={colors.brand_primary} />}>
        {/* Hero Card */}
        <View style={[s.hero, { backgroundColor: colors.brand_primary }]}>
          <View style={s.heroTop}>
            <View>
              <Text style={[s.heroGreeting, { color: colors.brand_contrast + 'CC' }]}>{greeting} 👋</Text>
              <Text style={[s.heroName, { color: colors.brand_contrast }]} numberOfLines={1}>{user?.name?.split(' ')[0]}</Text>
            </View>
            <View style={[s.schoolBadge, { backgroundColor: colors.brand_contrast + '20' }]}>
              <Text style={[s.schoolBadgeText, { color: colors.brand_contrast }]}>{school?.short_name || school?.name?.split(' ')[0]}</Text>
            </View>
          </View>
          <Text style={[s.heroSub, { color: colors.brand_contrast + 'CC' }]}>{school?.name}</Text>
        </View>

        {/* Stats Row */}
        <View style={s.statsRow}>
          <StatCard testID="stat-grade" label="Avg Grade" value={`${data?.stats?.average_grade ?? 0}%`} accent={colors.info} icon={<BookOpen size={18} color={colors.info} />} />
          <StatCard testID="stat-attendance" label="Attendance" value={`${data?.stats?.attendance_rate ?? 0}%`} accent={colors.success} icon={<UserCheck size={18} color={colors.success} />} />
          <StatCard testID="stat-goals" label="Active Goals" value={data?.stats?.active_goals ?? 0} accent={colors.warning} icon={<Target size={18} color={colors.warning} />} />
        </View>

        {/* Today's Schedule */}
        {data?.today_schedule?.length > 0 && (
          <View style={[s.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Today's Schedule</Text>
              <Calendar size={16} color={colors.text_tertiary} />
            </View>
            {data.today_schedule.slice(0, 4).map((item: any, i: number) => (
              <View key={i} style={[s.scheduleItem, i < data.today_schedule.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <View style={[s.timeBadge, { backgroundColor: colors.brand_primary + '18' }]}>
                  <Text style={[s.timeText, { color: colors.brand_primary }]}>{item.start_time}</Text>
                </View>
                <View style={s.scheduleInfo}>
                  <Text style={[s.subjectText, { color: colors.text_primary }]}>{item.subject}</Text>
                  <Text style={[s.roomText, { color: colors.text_tertiary }]}>{item.room} {item.teacher_name ? `· ${item.teacher_name}` : ''}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Grades Summary */}
        {data?.recent_grades?.length > 0 && (
          <View style={[s.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Recent Grades</Text>
            {data.recent_grades.slice(0, 4).map((g: any, i: number) => (
              <View key={i} style={{ marginBottom: spacing.md }}>
                <ProgressBar progress={g.score} label={g.subject} showLabel color={g.score >= 80 ? colors.success : g.score >= 60 ? colors.warning : colors.error} />
              </View>
            ))}
          </View>
        )}

        {/* Active Goals */}
        {data?.active_goals?.length > 0 && (
          <View>
            <Text style={[s.sectionTitle2, { color: colors.text_primary }]}>Active Goals</Text>
            {data.active_goals.map((g: any) => <GoalCard key={g.goal_id} goal={g} testID={`goal-${g.goal_id}`} />)}
          </View>
        )}

        {/* Announcements */}
        {data?.recent_announcements?.length > 0 && (
          <View>
            <Text style={[s.sectionTitle2, { color: colors.text_primary }]}>Announcements</Text>
            {data.recent_announcements.map((a: any) => <AnnouncementCard key={a.ann_id} item={a} testID={`ann-${a.ann_id}`} />)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl3 },
  loadText: { fontSize: 15 },
  hero: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  heroGreeting: { fontSize: 13, fontWeight: '500' },
  heroName: { fontSize: 26, fontWeight: '800' },
  heroSub: { fontSize: 13, marginTop: 4 },
  schoolBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full },
  schoolBadgeText: { fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', marginBottom: spacing.lg },
  section: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  sectionTitle2: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md, color: '#111' },
  scheduleItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.md },
  timeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm, minWidth: 52, alignItems: 'center' },
  timeText: { fontSize: 12, fontWeight: '700' },
  scheduleInfo: { flex: 1 },
  subjectText: { fontSize: 14, fontWeight: '600' },
  roomText: { fontSize: 12, marginTop: 1 },
});
