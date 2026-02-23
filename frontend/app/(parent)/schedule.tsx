import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import { Calendar, Clock, X, CheckCircle } from 'lucide-react-native';

export default function ParentSchedule() {
  const { colors, spacing, radius } = useTheme();
  const { token, user } = useAuth();
  const [slots, setSlots] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [selectedChild, setSelectedChild] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'available' | 'my-bookings'>('available');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const [s, b, dash] = await Promise.all([
      api.get('/api/schedule/slots', token!).catch(() => []),
      api.get('/api/bookings', token!).catch(() => []),
      api.get('/api/dashboard/parent', token!).catch(() => ({ children: [] })),
    ]);
    setSlots(s);
    setBookings(b);
    setStudents(dash.children || []);
    setLoading(false);
  };

  const bookMeeting = async () => {
    if (!selectedSlot || !selectedChild) {
      Alert.alert('Error', 'Please select a child');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/bookings', { slot_id: selectedSlot.slot_id, teacher_id: selectedSlot.teacher_id, child_id: selectedChild, notes }, token!);
      Alert.alert('Booked!', 'Meeting confirmed with ' + selectedSlot.teacher_name);
      setShowModal(false);
      setNotes('');
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const cancelBooking = async (bookingId: string) => {
    Alert.alert('Cancel Meeting', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: async () => {
        try {
          await api.put(`/api/bookings/${bookingId}/cancel`, {}, token!);
          loadData();
        } catch (e: any) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>Meetings</Text>

        {/* Tabs */}
        <View style={[s.tabs, { backgroundColor: colors.surface_highlight }]}>
          {[['available', 'Available Slots'], ['my-bookings', 'My Bookings']] as const}.map(([key, label]: [string, string]) => (
            <TouchableOpacity key={key} testID={`tab-${key}`} style={[s.tab, tab === key && { backgroundColor: colors.brand_primary }]} onPress={() => setTab(key as any)}>
              <Text style={[s.tabText, { color: tab === key ? colors.brand_contrast : colors.text_secondary }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          tab === 'available' ? (
            slots.length === 0 ? (
              <View style={s.empty}><Text style={[s.emptyText, { color: colors.text_tertiary }]}>No available slots right now</Text></View>
            ) : (
              slots.map((slot) => (
                <TouchableOpacity key={slot.slot_id} testID={`slot-${slot.slot_id}`} style={[s.slotCard, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => { setSelectedSlot(slot); setShowModal(true); }}>
                  <View style={s.slotTop}>
                    <View style={[s.teacherAvatar, { backgroundColor: colors.brand_primary }]}>
                      <Text style={[s.teacherInitial, { color: colors.brand_contrast }]}>{slot.teacher_name.charAt(0)}</Text>
                    </View>
                    <View style={s.slotInfo}>
                      <Text style={[s.teacherName, { color: colors.text_primary }]}>{slot.teacher_name}</Text>
                      <View style={s.timeRow}>
                        <Calendar size={12} color={colors.text_tertiary} />
                        <Text style={[s.slotDate, { color: colors.text_secondary }]}>{slot.date}</Text>
                        <Clock size={12} color={colors.text_tertiary} />
                        <Text style={[s.slotTime, { color: colors.text_secondary }]}>{slot.start_time}–{slot.end_time}</Text>
                      </View>
                    </View>
                    <View style={[s.bookBtn, { backgroundColor: colors.brand_primary }]}>
                      <Text style={[s.bookBtnText, { color: colors.brand_contrast }]}>Book</Text>
                    </View>
                  </View>
                  {slot.notes && <Text style={[s.slotNotes, { color: colors.text_tertiary }]}>{slot.notes}</Text>}
                </TouchableOpacity>
              ))
            )
          ) : (
            bookings.length === 0 ? (
              <View style={s.empty}><Text style={[s.emptyText, { color: colors.text_tertiary }]}>No bookings yet</Text></View>
            ) : (
              bookings.map((b) => (
                <View key={b.booking_id} testID={`booking-${b.booking_id}`} style={[s.bookingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={s.bookingHeader}>
                    <CheckCircle size={18} color={b.status === 'confirmed' ? colors.success : colors.text_tertiary} />
                    <View style={s.bookingInfo}>
                      <Text style={[s.bookingTeacher, { color: colors.text_primary }]}>{b.teacher_name}</Text>
                      <Text style={[s.bookingDate, { color: colors.text_secondary }]}>{b.date} · {b.start_time}–{b.end_time}</Text>
                    </View>
                    {b.status === 'confirmed' && (
                      <TouchableOpacity testID={`cancel-booking-${b.booking_id}`} style={[s.cancelBtn, { borderColor: colors.error + '40' }]} onPress={() => cancelBooking(b.booking_id)}>
                        <Text style={[s.cancelText, { color: colors.error }]}>Cancel</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {b.notes && <Text style={[s.bookingNotes, { color: colors.text_tertiary }]}>{b.notes}</Text>}
                  <View style={[s.statusBadge, { backgroundColor: b.status === 'confirmed' ? colors.success + '18' : colors.text_tertiary + '18' }]}>
                    <Text style={[s.statusText, { color: b.status === 'confirmed' ? colors.success : colors.text_tertiary }]}>{b.status}</Text>
                  </View>
                </View>
              ))
            )
          )
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={[s.modalCard, { backgroundColor: colors.surface }]}>
              <View style={s.modalHeader}>
                <Text style={[s.modalTitle, { color: colors.text_primary }]}>Book Meeting</Text>
                <TouchableOpacity testID="close-book-modal" onPress={() => setShowModal(false)}>
                  <X size={22} color={colors.text_secondary} />
                </TouchableOpacity>
              </View>
              {selectedSlot && (
                <View style={[s.slotPreview, { backgroundColor: colors.brand_primary + '18', borderRadius: 12, padding: 12, marginBottom: 16 }]}>
                  <Text style={[s.slotPreviewText, { color: colors.brand_primary }]}>{selectedSlot.teacher_name} · {selectedSlot.date} {selectedSlot.start_time}–{selectedSlot.end_time}</Text>
                </View>
              )}
              <Text style={[s.label, { color: colors.text_secondary }]}>For which child?</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {students.map((st) => (
                  <TouchableOpacity key={st.user_id} testID={`select-child-${st.user_id}`} style={[s.childChip, { backgroundColor: selectedChild === st.user_id ? colors.brand_primary : colors.surface_highlight, borderColor: colors.border }]} onPress={() => setSelectedChild(st.user_id)}>
                    <Text style={[s.childChipText, { color: selectedChild === st.user_id ? colors.brand_contrast : colors.text_primary }]}>{st.name.split(' ')[0]}</Text>
                  </TouchableOpacity>
                ))}
                {students.length === 0 && <Text style={{ color: colors.text_tertiary, fontSize: 13 }}>No children linked to account</Text>}
              </ScrollView>
              <Text style={[s.label, { color: colors.text_secondary }]}>Notes (optional)</Text>
              <TextInput testID="booking-notes-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={notes} onChangeText={setNotes} placeholder="e.g. Discuss math performance..." placeholderTextColor={colors.text_tertiary} multiline numberOfLines={2} />
              <TouchableOpacity testID="confirm-booking-btn" style={[s.confirmBtn, { backgroundColor: colors.brand_primary }]} onPress={bookMeeting} disabled={saving}>
                {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.confirmBtnText, { color: colors.brand_contrast }]}>Confirm Booking</Text>}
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
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg },
  tabs: { flexDirection: 'row', borderRadius: radius.lg, padding: 4, marginBottom: spacing.lg },
  tab: { flex: 1, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center' },
  tabText: { fontSize: 13, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyText: { fontSize: 14 },
  slotCard: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  slotTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  teacherAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  teacherInitial: { fontSize: 16, fontWeight: '700' },
  slotInfo: { flex: 1 },
  teacherName: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  slotDate: { fontSize: 12, marginRight: 8 },
  slotTime: { fontSize: 12 },
  bookBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full },
  bookBtnText: { fontSize: 12, fontWeight: '700' },
  slotNotes: { fontSize: 12, marginTop: spacing.sm },
  bookingCard: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  bookingHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bookingInfo: { flex: 1 },
  bookingTeacher: { fontSize: 14, fontWeight: '600' },
  bookingDate: { fontSize: 12, marginTop: 2 },
  bookingNotes: { fontSize: 12, marginTop: spacing.sm },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start', marginTop: 8 },
  statusText: { fontSize: 11, fontWeight: '600' },
  cancelBtn: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  cancelText: { fontSize: 12, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  slotPreviewText: { fontSize: 13, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  childChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  childChipText: { fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontSize: 14, marginBottom: spacing.lg, textAlignVertical: 'top', height: 72 },
  confirmBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center' },
  confirmBtnText: { fontSize: 16, fontWeight: '700' },
});
