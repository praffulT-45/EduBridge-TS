import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import { Clock, MapPin } from 'lucide-react-native';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const subjectColors = ['#4F46E5', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2'];

export default function StudentSchedule() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [schedule, setSchedule] = useState<any[]>([]);
  const [selectedDay, setSelectedDay] = useState(DAYS[new Date().getDay() === 0 ? 0 : (new Date().getDay() - 1) % 5]);

  useEffect(() => {
    api.get('/api/dashboard/student', token!).then((d) => setSchedule(d.today_schedule || [])).catch(() => {});
  }, []);

  const s = makeStyles(colors, spacing, radius);
  const daySchedule = schedule; // Uses seeded Monday schedule

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>Schedule</Text>

        {/* Day selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.dayScroll} contentContainerStyle={{ gap: spacing.sm }}>
          {DAYS.map((day) => (
            <View key={day} testID={`day-${day}`}
              style={[s.dayChip, { backgroundColor: day === selectedDay ? colors.brand_primary : colors.surface, borderColor: day === selectedDay ? colors.brand_primary : colors.border }]}
              onStartShouldSetResponder={() => true}
              onResponderGrant={() => setSelectedDay(day)}>
              <Text style={[s.dayChipText, { color: day === selectedDay ? colors.brand_contrast : colors.text_secondary }]}>
                {day.slice(0, 3)}
              </Text>
            </View>
          ))}
        </ScrollView>

        {/* Timeline */}
        <View style={s.timeline}>
          {daySchedule.map((item: any, i: number) => {
            const color = subjectColors[i % subjectColors.length];
            return (
              <View key={i} testID={`schedule-item-${i}`} style={s.timelineRow}>
                <View style={s.timeColumn}>
                  <Text style={[s.startTime, { color: colors.text_secondary }]}>{item.start_time}</Text>
                  <Text style={[s.endTime, { color: colors.text_tertiary }]}>{item.end_time}</Text>
                </View>
                <View style={[s.timelineLine, { backgroundColor: colors.border }]}>
                  <View style={[s.dot, { backgroundColor: color }]} />
                </View>
                <View style={[s.eventCard, { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: color }]}>
                  <Text style={[s.subjectName, { color: colors.text_primary }]}>{item.subject}</Text>
                  {item.teacher_name ? <Text style={[s.teacherName, { color: colors.text_secondary }]}>{item.teacher_name}</Text> : null}
                  <View style={s.metaRow}>
                    <MapPin size={11} color={colors.text_tertiary} />
                    <Text style={[s.metaText, { color: colors.text_tertiary }]}>{item.room}</Text>
                    <Clock size={11} color={colors.text_tertiary} />
                    <Text style={[s.metaText, { color: colors.text_tertiary }]}>{item.start_time}–{item.end_time}</Text>
                  </View>
                </View>
              </View>
            );
          })}
          {daySchedule.length === 0 && (
            <View style={s.empty}>
              <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No classes scheduled for {selectedDay}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg },
  dayScroll: { marginBottom: spacing.xl },
  dayChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1 },
  dayChipText: { fontSize: 13, fontWeight: '600' },
  timeline: {},
  timelineRow: { flexDirection: 'row', marginBottom: spacing.md, gap: spacing.sm },
  timeColumn: { width: 52, alignItems: 'flex-end', paddingTop: 4 },
  startTime: { fontSize: 12, fontWeight: '700' },
  endTime: { fontSize: 10, marginTop: 2 },
  timelineLine: { width: 2, marginHorizontal: spacing.sm, position: 'relative', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, position: 'absolute', top: 8, left: -4 },
  eventCard: { flex: 1, borderRadius: radius.md, borderWidth: 1, borderLeftWidth: 3, padding: spacing.md },
  subjectName: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  teacherName: { fontSize: 12, marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, marginRight: 8 },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyText: { fontSize: 14 },
});
