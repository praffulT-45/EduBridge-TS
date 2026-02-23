import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import { CheckCircle, XCircle, Clock, Users } from 'lucide-react-native';

export default function TeacherAttendance() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [studs, att] = await Promise.all([
        api.get('/api/students', token!),
        api.get('/api/attendance', token!),
      ]);
      setStudents(studs);
      const todayAtt: Record<string, string> = {};
      att.filter((a: any) => a.date === today).forEach((a: any) => { todayAtt[a.student_id] = a.status; });
      setAttendance(todayAtt);
    } catch {}
    setLoading(false);
  };

  const markAll = (status: string) => {
    const newAtt: Record<string, string> = {};
    students.forEach((s) => { newAtt[s.user_id] = status; });
    setAttendance(newAtt);
  };

  const toggle = (studentId: string, status: string) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const saveAttendance = async () => {
    setSaving(true);
    try {
      await Promise.all(
        Object.entries(attendance).map(([student_id, status]) =>
          api.post('/api/attendance', { student_id, date: today, status }, token!)
        )
      );
      Alert.alert('Saved!', 'Attendance saved successfully');
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const s = makeStyles(colors, spacing, radius);
  const presentCount = Object.values(attendance).filter((v) => v === 'present').length;
  const absentCount = Object.values(attendance).filter((v) => v === 'absent').length;

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>Attendance</Text>
        <Text style={[s.dateText, { color: colors.text_tertiary }]}>Today: {today}</Text>

        {/* Summary */}
        <View style={s.summaryRow}>
          <View style={[s.summaryCard, { backgroundColor: colors.success + '18' }]}>
            <CheckCircle size={18} color={colors.success} />
            <Text style={[s.summaryNum, { color: colors.success }]}>{presentCount}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_secondary }]}>Present</Text>
          </View>
          <View style={[s.summaryCard, { backgroundColor: colors.error + '18' }]}>
            <XCircle size={18} color={colors.error} />
            <Text style={[s.summaryNum, { color: colors.error }]}>{absentCount}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_secondary }]}>Absent</Text>
          </View>
          <View style={[s.summaryCard, { backgroundColor: colors.warning + '18' }]}>
            <Clock size={18} color={colors.warning} />
            <Text style={[s.summaryNum, { color: colors.warning }]}>{Object.values(attendance).filter((v) => v === 'late').length}</Text>
            <Text style={[s.summaryLabel, { color: colors.text_secondary }]}>Late</Text>
          </View>
        </View>

        {/* Bulk actions */}
        <View style={s.bulkRow}>
          <TouchableOpacity testID="mark-all-present" style={[s.bulkBtn, { backgroundColor: colors.success + '18', borderColor: colors.success + '40' }]} onPress={() => markAll('present')}>
            <Text style={[s.bulkText, { color: colors.success }]}>All Present</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="mark-all-absent" style={[s.bulkBtn, { backgroundColor: colors.error + '18', borderColor: colors.error + '40' }]} onPress={() => markAll('absent')}>
            <Text style={[s.bulkText, { color: colors.error }]}>All Absent</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          students.map((student) => {
            const status = attendance[student.user_id] || '';
            return (
              <View key={student.user_id} testID={`student-att-${student.user_id}`} style={[s.studentRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[s.avatar, { backgroundColor: colors.brand_primary }]}>
                  <Text style={[s.avatarText, { color: colors.brand_contrast }]}>{student.name.charAt(0)}</Text>
                </View>
                <Text style={[s.studentName, { color: colors.text_primary }]} numberOfLines={1}>{student.name}</Text>
                <View style={s.statusRow}>
                  {(['present', 'absent', 'late'] as const).map((st) => (
                    <TouchableOpacity testID={`att-${st}-${student.user_id}`} key={st} style={[s.statusBtn, status === st && { backgroundColor: st === 'present' ? colors.success : st === 'absent' ? colors.error : colors.warning }]} onPress={() => toggle(student.user_id, st)}>
                      <Text style={[s.statusBtnText, { color: status === st ? '#fff' : colors.text_tertiary }]}>{st.charAt(0).toUpperCase()}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            );
          })
        )}

        {students.length === 0 && !loading && (
          <View style={s.empty}>
            <Users size={40} color={colors.text_tertiary} />
            <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No students found</Text>
          </View>
        )}
      </ScrollView>

      {/* Save button */}
      <View style={[s.footer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TouchableOpacity testID="save-attendance-btn" style={[s.saveBtn, { backgroundColor: colors.brand_primary }]} onPress={saveAttendance} disabled={saving}>
          {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.saveBtnText, { color: colors.brand_contrast }]}>Save Attendance ({Object.keys(attendance).length}/{students.length})</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 100 },
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  dateText: { fontSize: 13, marginBottom: spacing.lg },
  summaryRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  summaryCard: { flex: 1, borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: 4 },
  summaryNum: { fontSize: 22, fontWeight: '800' },
  summaryLabel: { fontSize: 11 },
  bulkRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  bulkBtn: { flex: 1, borderWidth: 1, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center' },
  bulkText: { fontSize: 13, fontWeight: '600' },
  studentRow: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.sm },
  avatar: { width: 36, height: 36, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14, fontWeight: '700' },
  studentName: { flex: 1, fontSize: 14, fontWeight: '500' },
  statusRow: { flexDirection: 'row', gap: 4 },
  statusBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E5E7EB' },
  statusBtnText: { fontSize: 11, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3, gap: spacing.md },
  emptyText: { fontSize: 14 },
  footer: { padding: spacing.lg, borderTopWidth: 1 },
  saveBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { fontSize: 15, fontWeight: '700' },
});
