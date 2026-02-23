import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import StatCard from '../../components/StatCard';
import AnnouncementCard from '../../components/AnnouncementCard';
import { Users, Megaphone, Activity, Calendar, TrendingUp, ChevronRight } from 'lucide-react-native';

export default function AdminDashboard() {
  const { colors, spacing, radius } = useTheme();
  const { user, school, token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = async () => {
    try {
      const d = await api.get('/api/dashboard/admin', token!);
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
  const announcements = data?.recent_announcements || [];
  const activities = data?.upcoming_activities || [];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={colors.brand_primary} />}>
        {/* Hero */}
        <View style={[s.hero, { backgroundColor: colors.brand_primary }]}>
          <Text style={[s.heroGreeting, { color: colors.brand_contrast + 'CC' }]}>Admin Dashboard 🏫</Text>
          <Text style={[s.heroName, { color: colors.brand_contrast }]}>{school?.name}</Text>
          <Text style={[s.heroAdmin, { color: colors.brand_contrast + 'CC' }]}>Managed by {user?.name}</Text>
        </View>

        {/* Stats */}
        <View style={s.statsRow}>
          <StatCard label="Students" value={stats.total_students ?? 0} accent={colors.brand_primary} icon={<Users size={18} color={colors.brand_primary} />} />
          <StatCard label="Teachers" value={stats.total_teachers ?? 0} accent={colors.info} icon={<TrendingUp size={18} color={colors.info} />} />
          <StatCard label="Parents" value={stats.total_parents ?? 0} accent={colors.success} icon={<Users size={18} color={colors.success} />} />
          <StatCard label="Attendance Today" value={stats.today_attendance ?? 0} accent={colors.warning} icon={<Calendar size={18} color={colors.warning} />} />
        </View>

        {/* Quick actions */}
        <View style={[s.quickActions, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Quick Actions</Text>
          <View style={s.actionGrid}>
            {[
              { label: 'New Announcement', icon: <Megaphone size={20} color={colors.brand_contrast} />, color: colors.brand_primary, route: '/(admin)/announcements' },
              { label: 'New Activity', icon: <Activity size={20} color={colors.brand_contrast} />, color: colors.success, route: '/(admin)/activities' },
            ].map((action) => (
              <TouchableOpacity key={action.label} testID={`action-${action.label}`} style={[s.actionBtn, { backgroundColor: action.color }]}>
                {action.icon}
                <Text style={[s.actionBtnText, { color: colors.brand_contrast }]}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Upcoming Activities */}
        {activities.length > 0 && (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Upcoming Activities</Text>
            {activities.slice(0, 3).map((act: any) => (
              <View key={act.activity_id} testID={`activity-${act.activity_id}`} style={[s.activityCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[s.actIcon, { backgroundColor: colors.brand_primary + '18' }]}>
                  <Activity size={18} color={colors.brand_primary} />
                </View>
                <View style={s.actInfo}>
                  <Text style={[s.actTitle, { color: colors.text_primary }]}>{act.title}</Text>
                  <Text style={[s.actDate, { color: colors.text_secondary }]}>{act.date} · {act.location}</Text>
                  <Text style={[s.actRsvp, { color: colors.text_tertiary }]}>{act.rsvp_count || 0} RSVPs</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Recent Announcements */}
        {announcements.length > 0 && (
          <View>
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Recent Announcements</Text>
            {announcements.slice(0, 3).map((a: any) => <AnnouncementCard key={a.ann_id} item={a} testID={`ann-${a.ann_id}`} />)}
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
  heroName: { fontSize: 24, fontWeight: '800', marginTop: 2 },
  heroAdmin: { fontSize: 13, marginTop: 4 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  quickActions: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  actionGrid: { flexDirection: 'row', gap: spacing.md },
  actionBtn: { flex: 1, borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: spacing.sm },
  actionBtnText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  activityCard: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md, gap: spacing.md },
  actIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  actInfo: { flex: 1 },
  actTitle: { fontSize: 14, fontWeight: '600' },
  actDate: { fontSize: 12, marginTop: 2 },
  actRsvp: { fontSize: 11, marginTop: 2 },
});
