import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import StatCard from '../../components/StatCard';
import AnnouncementCard from '../../components/AnnouncementCard';
import ProgressBar from '../../components/ProgressBar';
import { BookOpen, UserCheck, Target, Calendar, User, ChevronRight } from 'lucide-react-native';

export default function ParentDashboard() {
  const { colors, spacing, radius } = useTheme();
  const { user, school, token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = async () => {
    try {
      const d = await api.get('/api/dashboard/parent', token!);
      setData(d);
    } catch {}
    setLoading(false);
    setRefresh(false);
  };

  useEffect(() => { load(); }, []);
  const s = makeStyles(colors, spacing, radius);
  const gradeColor = (s: number) => s >= 80 ? colors.success : s >= 65 ? colors.warning : colors.error;

  if (loading) return (
    <SafeAreaView style={s.safe}><View style={s.center}><Text style={[s.loadText, { color: colors.text_tertiary }]}>Loading...</Text></View></SafeAreaView>
  );

  const children = data?.children || [];
  const bookings = data?.upcoming_bookings || [];
  const announcements = data?.recent_announcements || [];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={colors.brand_primary} />}>
        {/* Hero */}
        <View style={[s.hero, { backgroundColor: colors.brand_primary }]}>
          <Text style={[s.heroGreeting, { color: colors.brand_contrast + 'CC' }]}>Parent Portal 👨‍👩‍👧</Text>
          <Text style={[s.heroName, { color: colors.brand_contrast }]}>{user?.name?.split(' ')[0]}</Text>
          <Text style={[s.heroSub, { color: colors.brand_contrast + 'CC' }]}>{school?.name}</Text>
        </View>

        {/* Stats Row */}
        <View style={s.statsRow}>
          <StatCard label="Children" value={children.length} accent={colors.brand_primary} icon={<User size={18} color={colors.brand_primary} />} />
          <StatCard label="Meetings" value={bookings.filter((b: any) => b.status === 'confirmed').length} accent={colors.success} icon={<Calendar size={18} color={colors.success} />} />
          <StatCard label="Updates" value={announcements.length} accent={colors.warning} icon={<BookOpen size={18} color={colors.warning} />} />
        </View>

        {/* Children overview */}
        {children.length > 0 ? (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Your Children</Text>
            {children.map((child: any) => (
              <View key={child.user_id} testID={`child-${child.user_id}`} style={[s.childCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={s.childHeader}>
                  <View style={[s.avatar, { backgroundColor: colors.brand_primary }]}>
                    <Text style={[s.avatarText, { color: colors.brand_contrast }]}>{child.name.charAt(0)}</Text>
                  </View>
                  <View style={s.childInfo}>
                    <Text style={[s.childName, { color: colors.text_primary }]}>{child.name}</Text>
                    <Text style={[s.childSchool, { color: colors.text_tertiary }]}>{school?.name}</Text>
                  </View>
                  <View style={[s.gradeBadge, { backgroundColor: gradeColor(child.avg_grade) + '18' }]}>
                    <Text style={[s.gradeText, { color: gradeColor(child.avg_grade) }]}>{child.avg_grade}%</Text>
                  </View>
                </View>
                <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                  <ProgressBar progress={child.avg_grade} label="Avg Grade" showLabel color={gradeColor(child.avg_grade)} />
                  <ProgressBar progress={child.attendance_rate} label="Attendance" showLabel color={child.attendance_rate >= 85 ? colors.success : colors.warning} />
                </View>
                <View style={s.childStats}>
                  <View style={[s.statChip, { backgroundColor: colors.brand_primary + '18' }]}>
                    <Target size={12} color={colors.brand_primary} />
                    <Text style={[s.statChipText, { color: colors.brand_primary }]}>{child.active_goals} active goals</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={[s.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <User size={32} color={colors.text_tertiary} />
            <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No children linked to your account yet</Text>
          </View>
        )}

        {/* Upcoming bookings */}
        {bookings.length > 0 && (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Upcoming Meetings</Text>
            {bookings.slice(0, 2).map((b: any) => (
              <View key={b.booking_id} testID={`booking-${b.booking_id}`} style={[s.bookingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[s.bookingIcon, { backgroundColor: colors.info + '18' }]}>
                  <Calendar size={18} color={colors.info} />
                </View>
                <View style={s.bookingInfo}>
                  <Text style={[s.bookingTeacher, { color: colors.text_primary }]}>{b.teacher_name}</Text>
                  <Text style={[s.bookingDate, { color: colors.text_secondary }]}>{b.date} · {b.start_time}–{b.end_time}</Text>
                  {b.notes && <Text style={[s.bookingNotes, { color: colors.text_tertiary }]} numberOfLines={1}>{b.notes}</Text>}
                </View>
                <View style={[s.statusBadge, { backgroundColor: b.status === 'confirmed' ? colors.success + '18' : colors.error + '18' }]}>
                  <Text style={[s.statusText, { color: b.status === 'confirmed' ? colors.success : colors.error }]}>{b.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Announcements */}
        {announcements.length > 0 && (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>School Updates</Text>
            {announcements.map((a: any) => <AnnouncementCard key={a.ann_id} item={a} testID={`ann-${a.ann_id}`} />)}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadText: { fontSize: 15 },
  hero: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  heroGreeting: { fontSize: 13, fontWeight: '500' },
  heroName: { fontSize: 26, fontWeight: '800' },
  heroSub: { fontSize: 13, marginTop: 4 },
  statsRow: { flexDirection: 'row', marginBottom: spacing.lg },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  childCard: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.md },
  childHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700' },
  childInfo: { flex: 1 },
  childName: { fontSize: 15, fontWeight: '700' },
  childSchool: { fontSize: 12, marginTop: 2 },
  gradeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full },
  gradeText: { fontSize: 14, fontWeight: '800' },
  childStats: { flexDirection: 'row', marginTop: spacing.md },
  statChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, gap: 4 },
  statChipText: { fontSize: 11, fontWeight: '600' },
  emptyCard: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.xl3, alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  emptyText: { fontSize: 14, textAlign: 'center' },
  bookingCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md, gap: spacing.md },
  bookingIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  bookingInfo: { flex: 1 },
  bookingTeacher: { fontSize: 14, fontWeight: '600' },
  bookingDate: { fontSize: 12, marginTop: 2 },
  bookingNotes: { fontSize: 11, marginTop: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  statusText: { fontSize: 11, fontWeight: '600' },
});
