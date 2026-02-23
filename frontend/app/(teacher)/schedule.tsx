import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput, ActivityIndicator, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import { Calendar, Plus, X, Clock } from 'lucide-react-native';

export default function TeacherSchedule() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [slots, setSlots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ date: '', start_time: '14:00', end_time: '15:00', notes: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadSlots(); }, []);

  const loadSlots = async () => {
    setLoading(true);
    const data = await api.get('/api/schedule/slots', token!).catch(() => []);
    setSlots(data);
    setLoading(false);
  };

  const createSlot = async () => {
    if (!form.date || !form.start_time || !form.end_time) {
      Alert.alert('Error', 'Date and times are required');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/schedule/slots', form, token!);
      setShowModal(false);
      setForm({ date: '', start_time: '14:00', end_time: '15:00', notes: '' });
      loadSlots();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const s = makeStyles(colors, spacing, radius);
  const defDate = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
  const available = slots.filter((s) => !s.is_booked);
  const booked = slots.filter((s) => s.is_booked);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <Text style={[s.pageTitle, { color: colors.text_primary }]}>Availability</Text>
          <TouchableOpacity testID="create-slot-btn" style={[s.addBtn, { backgroundColor: colors.brand_primary }]} onPress={() => { setForm({ ...form, date: defDate }); setShowModal(true); }}>
            <Plus size={18} color={colors.brand_contrast} />
            <Text style={[s.addBtnText, { color: colors.brand_contrast }]}>Add Slot</Text>
          </TouchableOpacity>
        </View>

        {/* Summary */}
        <View style={s.statsRow}>
          <View style={[s.statCard, { backgroundColor: colors.success + '18' }]}>
            <Text style={[s.statNum, { color: colors.success }]}>{available.length}</Text>
            <Text style={[s.statLabel, { color: colors.text_secondary }]}>Available</Text>
          </View>
          <View style={[s.statCard, { backgroundColor: colors.warning + '18' }]}>
            <Text style={[s.statNum, { color: colors.warning }]}>{booked.length}</Text>
            <Text style={[s.statLabel, { color: colors.text_secondary }]}>Booked</Text>
          </View>
        </View>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          slots.length === 0 ? (
            <View style={s.empty}>
              <Calendar size={40} color={colors.text_tertiary} />
              <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No availability slots added yet</Text>
            </View>
          ) : (
            slots.map((slot) => (
              <View key={slot.slot_id} testID={`slot-${slot.slot_id}`} style={[s.slotCard, { backgroundColor: colors.surface, borderColor: slot.is_booked ? colors.warning + '60' : colors.success + '60' }]}>
                <View style={[s.slotDate, { backgroundColor: slot.is_booked ? colors.warning + '18' : colors.success + '18' }]}>
                  <Calendar size={16} color={slot.is_booked ? colors.warning : colors.success} />
                  <Text style={[s.slotDateText, { color: slot.is_booked ? colors.warning : colors.success }]}>{slot.date}</Text>
                </View>
                <View style={s.slotTimes}>
                  <Clock size={14} color={colors.text_tertiary} />
                  <Text style={[s.slotTime, { color: colors.text_secondary }]}>{slot.start_time} – {slot.end_time}</Text>
                </View>
                {slot.notes && <Text style={[s.slotNotes, { color: colors.text_tertiary }]}>{slot.notes}</Text>}
                <View style={[s.statusBadge, { backgroundColor: slot.is_booked ? colors.warning + '18' : colors.success + '18' }]}>
                  <Text style={[s.statusText, { color: slot.is_booked ? colors.warning : colors.success }]}>{slot.is_booked ? 'Booked' : 'Available'}</Text>
                </View>
              </View>
            ))
          )
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={[s.modalCard, { backgroundColor: colors.surface }]}>
              <View style={s.modalHeader}>
                <Text style={[s.modalTitle, { color: colors.text_primary }]}>Add Availability</Text>
                <TouchableOpacity testID="close-slot-modal" onPress={() => setShowModal(false)}>
                  <X size={22} color={colors.text_secondary} />
                </TouchableOpacity>
              </View>
              <Text style={[s.label, { color: colors.text_secondary }]}>Date (YYYY-MM-DD) *</Text>
              <TextInput testID="slot-date-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.date} onChangeText={(v) => setForm({ ...form, date: v })} placeholder="e.g. 2026-03-15" placeholderTextColor={colors.text_tertiary} />
              <View style={s.timeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.label, { color: colors.text_secondary }]}>Start Time</Text>
                  <TextInput testID="slot-start-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.start_time} onChangeText={(v) => setForm({ ...form, start_time: v })} placeholder="14:00" placeholderTextColor={colors.text_tertiary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.label, { color: colors.text_secondary }]}>End Time</Text>
                  <TextInput testID="slot-end-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.end_time} onChangeText={(v) => setForm({ ...form, end_time: v })} placeholder="15:00" placeholderTextColor={colors.text_tertiary} />
                </View>
              </View>
              <Text style={[s.label, { color: colors.text_secondary }]}>Notes (optional)</Text>
              <TextInput testID="slot-notes-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.notes} onChangeText={(v) => setForm({ ...form, notes: v })} placeholder="e.g. Math discussion" placeholderTextColor={colors.text_tertiary} />
              <TouchableOpacity testID="submit-slot-btn" style={[s.submitBtn, { backgroundColor: colors.brand_primary }]} onPress={createSlot} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.submitBtnText, { color: colors.brand_contrast }]}>Add Slot</Text>}
              </TouchableOpacity>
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
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  statCard: { flex: 1, borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: 4 },
  statNum: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '500' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3, gap: spacing.md },
  emptyText: { fontSize: 14 },
  slotCard: { borderRadius: radius.lg, borderWidth: 1.5, padding: spacing.lg, marginBottom: spacing.md },
  slotDate: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm, alignSelf: 'flex-start', marginBottom: spacing.sm },
  slotDateText: { fontSize: 13, fontWeight: '700' },
  slotTimes: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  slotTime: { fontSize: 14, fontWeight: '600' },
  slotNotes: { fontSize: 12, marginBottom: spacing.sm },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, alignSelf: 'flex-start', marginTop: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontSize: 15, marginBottom: spacing.lg },
  timeRow: { flexDirection: 'row', gap: spacing.md },
  submitBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  submitBtnText: { fontSize: 16, fontWeight: '700' },
});
