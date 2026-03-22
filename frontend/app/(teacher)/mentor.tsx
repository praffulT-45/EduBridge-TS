import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { usePageFetch, useApiCall, PageURI, Action } from '../../utils/AAPI';
import ProgressBar from '../../components/ProgressBar';
import {
  Brain, Users, AlertTriangle, TrendingUp, ChevronRight,
  ArrowLeft, BarChart3, Target, Sparkles, Shield,
} from 'lucide-react-native';

type ViewMode = 'overview' | 'student_detail';

export default function TeacherMentorScreen() {
  const { colors, spacing, radius } = useTheme();
  const [view, setView] = useState<ViewMode>('overview');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      {view === 'overview' && (
        <OverviewView
          colors={colors} spacing={spacing} radius={radius} s={s}
          onSelectStudent={(id: string) => { setSelectedStudentId(id); setView('student_detail'); }}
        />
      )}
      {view === 'student_detail' && selectedStudentId && (
        <StudentDetailView
          studentId={selectedStudentId}
          colors={colors} spacing={spacing} radius={radius} s={s}
          onBack={() => setView('overview')}
        />
      )}
    </SafeAreaView>
  );
}

function OverviewView({ colors, spacing, radius, s, onSelectStudent }: any) {
  const { data, loading, refetch } = usePageFetch(PageURI.TEACHER_MENTOR_OVERVIEW);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const onRefresh = async () => { setRefreshing(true); await refetch(); setRefreshing(false); };

  if (loading) return <View style={s.center}><ActivityIndicator color={colors.brand_primary} size="large" /><Text style={[s.loadText, { color: colors.text_tertiary }]}>Analyzing students...</Text></View>;

  const summary = data?.summary;
  const students = (data?.students || []).filter((st: any) => filter === 'all' || st.riskLevel === filter);

  const riskColor = (level: string) => level === 'high' ? colors.error : level === 'medium' ? colors.warning : colors.success;

  return (
    <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand_primary} />}>
      <View style={[s.hero, { backgroundColor: colors.brand_primary }]}>
        <View style={s.heroTop}>
          <View>
            <Text style={[s.heroSub, { color: colors.brand_contrast + 'CC' }]}>Mentor Overview</Text>
            <Text style={[s.heroTitle, { color: colors.brand_contrast }]}>Student Insights</Text>
          </View>
          <Brain size={32} color={colors.brand_contrast} />
        </View>
      </View>

      {/* Summary Cards */}
      {summary && (
        <View style={s.summaryRow}>
          <View style={[s.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Users size={18} color={colors.info} />
            <Text style={[s.summaryValue, { color: colors.text_primary }]}>{summary.total}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_tertiary }]}>Students</Text>
          </View>
          <View style={[s.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <BarChart3 size={18} color={colors.success} />
            <Text style={[s.summaryValue, { color: colors.text_primary }]}>{summary.avg_grade}%</Text>
            <Text style={[s.summaryLabel, { color: colors.text_tertiary }]}>Avg Grade</Text>
          </View>
          <View style={[s.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AlertTriangle size={18} color={colors.error} />
            <Text style={[s.summaryValue, { color: colors.text_primary }]}>{summary.high_risk}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_tertiary }]}>High Risk</Text>
          </View>
        </View>
      )}

      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
        {(['all', 'high', 'medium', 'low'] as const).map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f)}
            style={[s.filterChip, { backgroundColor: filter === f ? colors.brand_primary : colors.surface, borderColor: filter === f ? colors.brand_primary : colors.border }]}>
            <Text style={[s.filterText, { color: filter === f ? colors.brand_contrast : colors.text_secondary }]}>
              {f === 'all' ? 'All' : f === 'high' ? 'High Risk' : f === 'medium' ? 'Medium' : 'Low Risk'}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Student List */}
      <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Students ({students.length})</Text>
      {students.map((st: any) => (
        <TouchableOpacity key={st.studentId}
          style={[s.studentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => onSelectStudent(st.studentId)}>
          <View style={[s.riskDot, { backgroundColor: riskColor(st.riskLevel) }]} />
          <View style={{ flex: 1 }}>
            <Text style={[s.studentName, { color: colors.text_primary }]}>{st.studentName}</Text>
            <View style={s.studentMeta}>
              <Text style={[s.metaText, { color: colors.text_tertiary }]}>Avg: {st.overallAverage}%</Text>
              <Text style={[s.metaText, { color: colors.text_tertiary }]}>Att: {st.attendanceRate}%</Text>
              <Text style={[s.metaText, { color: colors.text_tertiary }]}>{st.peerPercentile}th pct</Text>
            </View>
            {st.riskFactors?.length > 0 && (
              <Text style={[s.riskText, { color: riskColor(st.riskLevel) }]} numberOfLines={1}>
                {st.riskFactors[0]}
              </Text>
            )}
          </View>
          <ChevronRight size={18} color={colors.text_tertiary} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function StudentDetailView({ studentId, colors, spacing, radius, s, onBack }: any) {
  const { data, loading, refetch } = usePageFetch(PageURI.TEACHER_MENTOR_STUDENT, { student_id: studentId });
  const { execute, loading: generating } = useApiCall();

  const generateReport = async () => {
    try {
      await execute(Action.MENTOR_REPORT_GENERATE, { student_id: studentId });
      refetch();
      Alert.alert('Done', 'Report generated successfully');
    } catch {
      Alert.alert('Error', 'Failed to generate report');
    }
  };

  const analytics = data?.analytics;
  const report = data?.latest_report;

  const riskColor = (level: string) => level === 'high' ? colors.error : level === 'medium' ? colors.warning : colors.success;

  return (
    <View style={{ flex: 1 }}>
      <View style={[s.headerBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={onBack}><ArrowLeft size={22} color={colors.text_primary} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: colors.text_primary }]} numberOfLines={1}>{analytics?.studentName || 'Student'}</Text>
        <Shield size={22} color={colors.brand_primary} />
      </View>

      {loading ? (
        <View style={s.center}><ActivityIndicator color={colors.brand_primary} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={s.scroll}>
          {analytics && (
            <>
              {/* Risk Banner */}
              {analytics.riskLevel !== 'low' && (
                <View style={[s.riskBanner, { backgroundColor: riskColor(analytics.riskLevel) + '15' }]}>
                  <AlertTriangle size={20} color={riskColor(analytics.riskLevel)} />
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={[s.riskBannerTitle, { color: riskColor(analytics.riskLevel) }]}>
                      Risk Level: {analytics.riskLevel.toUpperCase()}
                    </Text>
                    {analytics.riskFactors?.map((f: string, i: number) => (
                      <Text key={i} style={[s.riskBannerFactor, { color: colors.text_secondary }]}>{f}</Text>
                    ))}
                  </View>
                </View>
              )}

              {/* Stats */}
              <View style={[s.detailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Performance</Text>
                <View style={s.detailStatRow}>
                  <View style={s.detailStatItem}>
                    <Text style={[s.detailStatValue, { color: colors.text_primary }]}>{analytics.overallAverage}%</Text>
                    <Text style={[s.detailStatLabel, { color: colors.text_tertiary }]}>Average</Text>
                  </View>
                  <View style={s.detailStatItem}>
                    <Text style={[s.detailStatValue, { color: colors.text_primary }]}>{analytics.attendanceRate}%</Text>
                    <Text style={[s.detailStatLabel, { color: colors.text_tertiary }]}>Attendance</Text>
                  </View>
                  <View style={s.detailStatItem}>
                    <Text style={[s.detailStatValue, { color: colors.text_primary }]}>{analytics.peerPercentile}th</Text>
                    <Text style={[s.detailStatLabel, { color: colors.text_tertiary }]}>Percentile</Text>
                  </View>
                </View>

                {analytics.gradesTrend?.map((t: any) => (
                  <View key={t.subject} style={s.trendRow}>
                    <Text style={[s.trendSubject, { color: colors.text_primary }]}>{t.subject}</Text>
                    <View style={[s.trendBadge, { backgroundColor: t.trend === 'improving' ? colors.success + '20' : t.trend === 'declining' ? colors.error + '20' : colors.text_tertiary + '20' }]}>
                      <TrendingUp size={12} color={t.trend === 'improving' ? colors.success : t.trend === 'declining' ? colors.error : colors.text_tertiary}
                        style={t.trend === 'declining' ? { transform: [{ rotate: '180deg' }] } : undefined} />
                      <Text style={{ fontSize: 11, fontWeight: '600', color: t.trend === 'improving' ? colors.success : t.trend === 'declining' ? colors.error : colors.text_tertiary, marginLeft: 4 }}>{t.trend}</Text>
                    </View>
                    <Text style={[s.trendScore, { color: colors.text_secondary }]}>{t.scores[t.scores.length - 1]}%</Text>
                  </View>
                ))}
              </View>

              {/* Goals */}
              <View style={[s.detailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Goals</Text>
                <View style={s.detailStatRow}>
                  <View style={s.detailStatItem}>
                    <Text style={[s.detailStatValue, { color: colors.success }]}>{analytics.goalStats.completed}</Text>
                    <Text style={[s.detailStatLabel, { color: colors.text_tertiary }]}>Done</Text>
                  </View>
                  <View style={s.detailStatItem}>
                    <Text style={[s.detailStatValue, { color: colors.info }]}>{analytics.goalStats.active}</Text>
                    <Text style={[s.detailStatLabel, { color: colors.text_tertiary }]}>Active</Text>
                  </View>
                  <View style={s.detailStatItem}>
                    <Text style={[s.detailStatValue, { color: colors.error }]}>{analytics.goalStats.overdue}</Text>
                    <Text style={[s.detailStatLabel, { color: colors.text_tertiary }]}>Overdue</Text>
                  </View>
                </View>
              </View>

              {/* Strengths / Weaknesses */}
              <View style={[s.detailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Subjects</Text>
                {analytics.strengths?.length > 0 && (
                  <View style={{ marginBottom: spacing.sm }}>
                    <Text style={[s.swLabel, { color: colors.success }]}>Strengths</Text>
                    <Text style={[s.swText, { color: colors.text_secondary }]}>{analytics.strengths.join(', ')}</Text>
                  </View>
                )}
                {analytics.weaknesses?.length > 0 && (
                  <View>
                    <Text style={[s.swLabel, { color: colors.error }]}>Needs Improvement</Text>
                    <Text style={[s.swText, { color: colors.text_secondary }]}>{analytics.weaknesses.join(', ')}</Text>
                  </View>
                )}
              </View>
            </>
          )}

          {/* Latest Report */}
          {report && (
            <View style={[s.detailCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Latest Report</Text>
              <Text style={[s.reportDate, { color: colors.text_tertiary }]}>
                {new Date(report.generated_at).toLocaleDateString()} ({report.report_type})
              </Text>
              <Text style={[s.reportSummary, { color: colors.text_secondary }]}>{report.summary}</Text>
            </View>
          )}

          <TouchableOpacity style={[s.genButton, { backgroundColor: colors.brand_primary }]} onPress={generateReport} disabled={generating}>
            {generating ? <ActivityIndicator color={colors.brand_contrast} size="small" /> : <Sparkles size={18} color={colors.brand_contrast} />}
            <Text style={[s.genButtonText, { color: colors.brand_contrast }]}>{generating ? 'Generating...' : 'Generate Report'}</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl3 },
  loadText: { fontSize: 14, marginTop: spacing.sm },
  hero: { borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroSub: { fontSize: 13, fontWeight: '500' },
  heroTitle: { fontSize: 22, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  summaryRow: { flexDirection: 'row', marginBottom: spacing.lg, gap: spacing.sm },
  summaryCard: { flex: 1, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, alignItems: 'center' },
  summaryValue: { fontSize: 22, fontWeight: '700', marginTop: 4 },
  summaryLabel: { fontSize: 11, fontWeight: '500' },
  filterRow: { paddingBottom: spacing.md, gap: spacing.sm },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  filterText: { fontSize: 12, fontWeight: '600' },
  studentCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.sm, gap: spacing.md },
  riskDot: { width: 10, height: 10, borderRadius: 5 },
  studentName: { fontSize: 15, fontWeight: '600' },
  studentMeta: { flexDirection: 'row', gap: spacing.md, marginTop: 2 },
  metaText: { fontSize: 11 },
  riskText: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  headerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center', marginHorizontal: spacing.md },
  riskBanner: { borderRadius: radius.lg, flexDirection: 'row', padding: spacing.lg, marginBottom: spacing.lg, alignItems: 'flex-start' },
  riskBannerTitle: { fontSize: 14, fontWeight: '700' },
  riskBannerFactor: { fontSize: 12, marginTop: 3 },
  detailCard: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  detailStatRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: spacing.md },
  detailStatItem: { alignItems: 'center' },
  detailStatValue: { fontSize: 24, fontWeight: '700' },
  detailStatLabel: { fontSize: 11, fontWeight: '500', marginTop: 2 },
  trendRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.xs, gap: spacing.sm },
  trendSubject: { flex: 1, fontSize: 13, fontWeight: '600' },
  trendBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  trendScore: { fontSize: 13, fontWeight: '600', minWidth: 36, textAlign: 'right' },
  swLabel: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  swText: { fontSize: 13 },
  reportDate: { fontSize: 12, marginBottom: spacing.sm },
  reportSummary: { fontSize: 13, lineHeight: 20 },
  genButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: radius.lg, marginBottom: spacing.lg, gap: spacing.sm },
  genButtonText: { fontSize: 15, fontWeight: '600' },
});
