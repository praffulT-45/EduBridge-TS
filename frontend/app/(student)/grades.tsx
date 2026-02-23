import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import ProgressBar from '../../components/ProgressBar';
import { Award } from 'lucide-react-native';

export default function StudentGrades() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [grades, setGrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/grades', token!).then(setGrades).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const subjectMap: Record<string, number[]> = {};
  grades.forEach((g) => {
    if (!subjectMap[g.subject]) subjectMap[g.subject] = [];
    subjectMap[g.subject].push(g.score);
  });
  const subjects = Object.entries(subjectMap).map(([subject, scores]) => ({
    subject,
    avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    scores,
  }));
  const overall = subjects.length ? Math.round(subjects.reduce((s, x) => s + x.avg, 0) / subjects.length) : 0;

  const gradeColor = (s: number) => s >= 90 ? colors.success : s >= 75 ? colors.info : s >= 60 ? colors.warning : colors.error;
  const gradeLetter = (s: number) => s >= 90 ? 'A' : s >= 80 ? 'B' : s >= 70 ? 'C' : s >= 60 ? 'D' : 'F';

  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>My Grades</Text>

        {/* Overall GPA card */}
        <View style={[s.overallCard, { backgroundColor: colors.brand_primary }]}>
          <Award size={32} color={colors.brand_contrast + 'CC'} />
          <Text style={[s.overallPct, { color: colors.brand_contrast }]}>{overall}%</Text>
          <Text style={[s.overallLetter, { color: colors.brand_contrast + 'CC' }]}>Overall · {gradeLetter(overall)}</Text>
        </View>

        {/* Subject cards */}
        {subjects.map((item, i) => (
          <View key={i} testID={`grade-${item.subject}`} style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.cardHeader}>
              <View style={[s.iconBox, { backgroundColor: gradeColor(item.avg) + '18' }]}>
                <Text style={[s.iconText, { color: gradeColor(item.avg) }]}>{gradeLetter(item.avg)}</Text>
              </View>
              <View style={s.cardInfo}>
                <Text style={[s.subjectName, { color: colors.text_primary }]}>{item.subject}</Text>
                <Text style={[s.scoreCount, { color: colors.text_tertiary }]}>{item.scores.length} assessment{item.scores.length > 1 ? 's' : ''}</Text>
              </View>
              <Text style={[s.avgScore, { color: gradeColor(item.avg) }]}>{item.avg}%</Text>
            </View>
            <View style={{ marginTop: spacing.md }}>
              <ProgressBar progress={item.avg} color={gradeColor(item.avg)} height={8} showLabel />
            </View>
          </View>
        ))}

        {grades.length === 0 && !loading && (
          <View style={s.empty}>
            <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No grades recorded yet</Text>
          </View>
        )}

        {/* Bar chart visualization */}
        {subjects.length > 0 && (
          <View style={[s.chartCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.chartTitle, { color: colors.text_primary }]}>Performance Overview</Text>
            <View style={s.barChart}>
              {subjects.map((item, i) => (
                <View key={i} style={s.barItem}>
                  <Text style={[s.barScore, { color: gradeColor(item.avg) }]}>{item.avg}</Text>
                  <View style={[s.bar, { height: (item.avg / 100) * 80, backgroundColor: gradeColor(item.avg) }]} />
                  <Text style={[s.barLabel, { color: colors.text_tertiary }]} numberOfLines={1}>{item.subject.substring(0, 4)}</Text>
                </View>
              ))}
            </View>
            <View style={[s.benchmarkLine, { top: 20 * (1 - 0.8), borderColor: colors.text_tertiary }]}>
              <Text style={[s.benchmarkText, { color: colors.text_tertiary }]}>80% target</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg },
  overallCard: { borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', marginBottom: spacing.lg, gap: spacing.sm },
  overallPct: { fontSize: 48, fontWeight: '800' },
  overallLetter: { fontSize: 16 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 16, fontWeight: '800' },
  cardInfo: { flex: 1 },
  subjectName: { fontSize: 15, fontWeight: '700' },
  scoreCount: { fontSize: 12, marginTop: 2 },
  avgScore: { fontSize: 20, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyText: { fontSize: 15 },
  chartCard: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginTop: spacing.md },
  chartTitle: { fontSize: 15, fontWeight: '700', marginBottom: spacing.lg },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 100, justifyContent: 'space-around' },
  barItem: { alignItems: 'center', flex: 1, gap: 4 },
  bar: { width: 28, borderRadius: 6, minHeight: 4 },
  barScore: { fontSize: 10, fontWeight: '700' },
  barLabel: { fontSize: 10 },
  benchmarkLine: { position: 'absolute', left: spacing.lg, right: spacing.lg, borderTopWidth: 1, borderStyle: 'dashed' },
  benchmarkText: { fontSize: 9, position: 'absolute', right: 0, top: -12 },
});
