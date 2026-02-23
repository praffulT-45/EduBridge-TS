import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput, ActivityIndicator, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import GoalCard from '../../components/GoalCard';
import { Plus, X } from 'lucide-react-native';

const CATEGORIES = ['academic', 'behavioral', 'social'];

export default function TeacherGoals() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [goals, setGoals] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ student_id: '', title: '', description: '', target_date: '', category: 'academic' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const [g, s] = await Promise.all([
      api.get('/api/goals', token!).catch(() => []),
      api.get('/api/students', token!).catch(() => []),
    ]);
    setGoals(g);
    setStudents(s);
    setLoading(false);
  };

  const createGoal = async () => {
    if (!form.student_id || !form.title || !form.target_date) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/goals', form, token!);
      setShowModal(false);
      setForm({ student_id: '', title: '', description: '', target_date: '', category: 'academic' });
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const s = makeStyles(colors, spacing, radius);
  const defDate = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <Text style={[s.pageTitle, { color: colors.text_primary }]}>Goals</Text>
          <TouchableOpacity testID="create-goal-btn" style={[s.addBtn, { backgroundColor: colors.brand_primary }]} onPress={() => { setForm({ ...form, target_date: defDate }); setShowModal(true); }}>
            <Plus size={18} color={colors.brand_contrast} />
            <Text style={[s.addBtnText, { color: colors.brand_contrast }]}>New Goal</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          goals.length === 0 ? (
            <View style={s.empty}>
              <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No goals assigned yet</Text>
            </View>
          ) : (
            goals.map((g) => <GoalCard key={g.goal_id} goal={g} testID={`goal-${g.goal_id}`} />)
          )
        )}
      </ScrollView>

      {/* Create Goal Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={[s.modalCard, { backgroundColor: colors.surface }]}>
              <View style={s.modalHeader}>
                <Text style={[s.modalTitle, { color: colors.text_primary }]}>Assign New Goal</Text>
                <TouchableOpacity testID="close-modal" onPress={() => setShowModal(false)}>
                  <X size={22} color={colors.text_secondary} />
                </TouchableOpacity>
              </View>

              <ScrollView>
                {/* Student */}
                <Text style={[s.label, { color: colors.text_secondary }]}>Student *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.lg }}>
                  {students.map((st) => (
                    <TouchableOpacity key={st.user_id} testID={`select-student-${st.user_id}`}
                      style={[s.studentChip, { backgroundColor: form.student_id === st.user_id ? colors.brand_primary : colors.surface_highlight, borderColor: colors.border }]}
                      onPress={() => setForm({ ...form, student_id: st.user_id })}>
                      <Text style={[s.studentChipText, { color: form.student_id === st.user_id ? colors.brand_contrast : colors.text_primary }]}>{st.name.split(' ')[0]}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <Text style={[s.label, { color: colors.text_secondary }]}>Goal Title *</Text>
                <TextInput testID="goal-title-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="e.g., Improve Math to A grade" placeholderTextColor={colors.text_tertiary} />

                <Text style={[s.label, { color: colors.text_secondary }]}>Description</Text>
                <TextInput testID="goal-desc-input" style={[s.input, s.textarea, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} placeholder="Describe the goal in detail..." placeholderTextColor={colors.text_tertiary} multiline numberOfLines={3} />

                <Text style={[s.label, { color: colors.text_secondary }]}>Target Date *</Text>
                <TextInput testID="goal-date-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.target_date} onChangeText={(v) => setForm({ ...form, target_date: v })} placeholder="YYYY-MM-DD" placeholderTextColor={colors.text_tertiary} />

                <Text style={[s.label, { color: colors.text_secondary }]}>Category</Text>
                <View style={s.catRow}>
                  {CATEGORIES.map((c) => (
                    <TouchableOpacity key={c} testID={`cat-${c}`} style={[s.catChip, { backgroundColor: form.category === c ? colors.brand_primary : colors.surface_highlight, borderColor: colors.border }]} onPress={() => setForm({ ...form, category: c })}>
                      <Text style={[s.catText, { color: form.category === c ? colors.brand_contrast : colors.text_secondary }]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity testID="submit-goal-btn" style={[s.submitBtn, { backgroundColor: colors.brand_primary }]} onPress={createGoal} disabled={saving}>
                  {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.submitBtnText, { color: colors.brand_contrast }]}>Create Goal</Text>}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  pageTitle: { fontSize: 24, fontWeight: '800' },
  addBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, gap: 6 },
  addBtnText: { fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyText: { fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontSize: 15, marginBottom: spacing.lg },
  textarea: { height: 80, textAlignVertical: 'top' },
  studentChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, marginRight: spacing.sm },
  studentChipText: { fontSize: 13, fontWeight: '600' },
  catRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  catChip: { flex: 1, borderWidth: 1, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center' },
  catText: { fontSize: 12, fontWeight: '600' },
  submitBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  submitBtnText: { fontSize: 16, fontWeight: '700' },
});
