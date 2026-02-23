import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import StatCard from '../../components/StatCard';
import AnnouncementCard from '../../components/AnnouncementCard';
import { Users, Target, Calendar, Megaphone, User, ChevronRight } from 'lucide-react-native';

export default function TeacherDashboard() {
  const { colors, spacing, radius } = useTheme();
  const { user, school, token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = async () => {
    try {
      const d = await api.get('/api/dashboard/teacher', token!);
      setData(d);
    } catch {}
    setLoading(false);
    setRefresh(false);
  };

  useEffect(() => { load(); }, []);
  const s = makeStyles(colors, spacing, radius);

  if (loading) return (
    <SafeAreaView style={s.safe}><View style={s.center}><Text style={[s.loadText, { color: colors.text_tertiary }]}>Loading...</Text></View></SafeAreaView>
  );

  const stats = data?.stats || {};
  const students = data?.students || [];
  const goals = data?.recent_goals || [];
  const bookings = data?.upcoming_bookings || [];
  const announcements = data?.recent_announcements || [];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={colors.brand_primary} />}>
        {/* Hero */}
        <View style={[s.hero, { backgroundColor: colors.brand_primary }]}>
          <Text style={[s.heroGreeting, { color: colors.brand_contrast + 'CC' }]}>Teacher Portal 📚</Text>
          <Text style={[s.heroName, { color: colors.brand_contrast }]}>{user?.name}</Text>
          {user?.subject && <View style={[s.subjectTag, { backgroundColor: colors.brand_contrast + '20' }]}><Text style={[s.subjectTagText, { color: colors.brand_contrast }]}>{user.subject}</Text></View>}
          <Text style={[s.heroSub, { color: colors.brand_contrast + 'CC' }]}>{school?.name}</Text>
        </View>

        {/* Stats Row */}
        <View style={s.statsRow}>
          <StatCard label="Students" value={stats.total_students ?? 0} accent={colors.brand_primary} icon={<Users size={18} color={colors.brand_primary} />} />
          <StatCard label="Attendance Today" value={stats.today_attendance_count ?? 0} accent={colors.success} icon={<User size={18} color={colors.success} />} />
          <StatCard label="Active Goals" value={stats.active_goals ?? 0} accent={colors.warning} icon={<Target size={18} color={colors.warning} />} />
          <StatCard label="Meetings" value={stats.upcoming_meetings ?? 0} accent={colors.info} icon={<Calendar size={18} color={colors.info} />} />
        </View>

        {/* Quick student roster */}
        {students.length > 0 && (
          <View style={[s.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Student Roster</Text>
            <View style={s.avatarGrid}>
              {students.slice(0, 8).map((st: any, i: number) => (
                <View key={st.user_id} testID={`student-${st.user_id}`} style={s.studentItem}>
                  <View style={[s.studentAvatar, { backgroundColor: colors.brand_primary + (i % 2 === 0 ? '' : 'CC') }]}>
                    <Text style={[s.studentInitial, { color: colors.brand_contrast }]}>{st.name.charAt(0)}</Text>
                  </View>
                  <Text style={[s.studentName, { color: colors.text_secondary }]} numberOfLines={1}>{st.name.split(' ')[0]}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Upcoming meetings */}
        {bookings.length > 0 && (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Upcoming Meetings</Text>
            {bookings.map((b: any) => (
              <View key={b.booking_id} testID={`booking-${b.booking_id}`} style={[s.bookingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[s.bookingIcon, { backgroundColor: colors.info + '18' }]}>
                  <Calendar size={18} color={colors.info} />
                </View>
                <View style={s.bookingInfo}>
                  <Text style={[s.bookingTitle, { color: colors.text_primary }]}>{b.parent_name}</Text>
                  <Text style={[s.bookingDate, { color: colors.text_secondary }]}>{b.date} · {b.start_time}–{b.end_time}</Text>
                  {b.notes && <Text style={[s.bookingNotes, { color: colors.text_tertiary }]} numberOfLines={1}>{b.notes}</Text>}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recent announcements */}
        {announcements.length > 0 && (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>School Announcements</Text>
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
  heroName: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  subjectTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, marginTop: 6, alignSelf: 'flex-start' },
  subjectTagText: { fontSize: 12, fontWeight: '600' },
  heroSub: { fontSize: 13, marginTop: 6 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  section: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  studentItem: { alignItems: 'center', width: 56 },
  studentAvatar: { width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  studentInitial: { fontSize: 16, fontWeight: '700' },
  studentName: { fontSize: 10, textAlign: 'center' },
  bookingCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md, gap: spacing.md },
  bookingIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  bookingInfo: { flex: 1 },
  bookingTitle: { fontSize: 14, fontWeight: '600' },
  bookingDate: { fontSize: 12, marginTop: 2 },
  bookingNotes: { fontSize: 11, marginTop: 1 },
});
