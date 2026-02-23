import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import { Plus, X, Calendar, MapPin, Activity, Users } from 'lucide-react-native';

const CATEGORIES = ['academic', 'sports', 'arts', 'trip', 'general'];

export default function AdminActivities() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', date: '', location: '', category: 'general' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = () => {
    setLoading(true);
    api.get('/api/activities', token!).then(setActivities).catch(() => {}).finally(() => setLoading(false));
  };

  const createActivity = async () => {
    if (!form.title || !form.date || !form.location) {
      Alert.alert('Error', 'Title, date, and location are required');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/activities', form, token!);
      setShowModal(false);
      setForm({ title: '', description: '', date: '', location: '', category: 'general' });
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const catColor = (cat: string) => {
    switch (cat) {
      case 'academic': return colors.info;
      case 'sports': return colors.success;
      case 'arts': return colors.warning;
      case 'trip': return '#7C3AED';
      default: return colors.brand_primary;
    }
  };

  const defDate = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <Text style={[s.pageTitle, { color: colors.text_primary }]}>Activities</Text>
          <TouchableOpacity testID="create-activity-btn" style={[s.addBtn, { backgroundColor: colors.brand_primary }]} onPress={() => { setForm({ ...form, date: defDate }); setShowModal(true); }}>
            <Plus size={18} color={colors.brand_contrast} />
            <Text style={[s.addBtnText, { color: colors.brand_contrast }]}>Add</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          activities.length === 0 ? (
            <View style={s.empty}><Text style={[s.emptyText, { color: colors.text_tertiary }]}>No activities scheduled</Text></View>
          ) : (
            activities.map((act) => {
              const accent = catColor(act.category);
              return (
                <View key={act.activity_id} testID={`activity-${act.activity_id}`} style={[s.actCard, { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: accent }]}>
                  <View style={s.actHeader}>
                    <View style={[s.actIcon, { backgroundColor: accent + '18' }]}>
                      <Activity size={16} color={accent} />
                    </View>
                    <View style={s.actInfo}>
                      <Text style={[s.actTitle, { color: colors.text_primary }]}>{act.title}</Text>
                      <View style={[s.catBadge, { backgroundColor: accent + '18' }]}>
                        <Text style={[s.catText, { color: accent }]}>{act.category}</Text>
                      </View>
                    </View>
                  </View>
                  {act.description && <Text style={[s.actDesc, { color: colors.text_secondary }]} numberOfLines={2}>{act.description}</Text>}
                  <View style={s.actMeta}>
                    <Calendar size={12} color={colors.text_tertiary} />
                    <Text style={[s.metaText, { color: colors.text_secondary }]}>{act.date}</Text>
                    <MapPin size={12} color={colors.text_tertiary} />
                    <Text style={[s.metaText, { color: colors.text_secondary }]}>{act.location}</Text>
                    <Users size={12} color={colors.text_tertiary} />
                    <Text style={[s.metaText, { color: colors.text_secondary }]}>{act.rsvp_count || 0} RSVPs</Text>
                  </View>
                </View>
              );
            })
          )
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={[s.modalCard, { backgroundColor: colors.surface }]}>
              <View style={s.modalHeader}>
                <Text style={[s.modalTitle, { color: colors.text_primary }]}>New Activity</Text>
                <TouchableOpacity testID="close-activity-modal" onPress={() => setShowModal(false)}>
                  <X size={22} color={colors.text_secondary} />
                </TouchableOpacity>
              </View>
              <ScrollView>
                <Text style={[s.label, { color: colors.text_secondary }]}>Title *</Text>
                <TextInput testID="act-title-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="Activity name" placeholderTextColor={colors.text_tertiary} />
                <Text style={[s.label, { color: colors.text_secondary }]}>Description</Text>
                <TextInput testID="act-desc-input" style={[s.input, s.textarea, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} placeholder="Describe the activity..." placeholderTextColor={colors.text_tertiary} multiline numberOfLines={3} />
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.label, { color: colors.text_secondary }]}>Date (YYYY-MM-DD) *</Text>
                    <TextInput testID="act-date-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.date} onChangeText={(v) => setForm({ ...form, date: v })} placeholder="2026-03-15" placeholderTextColor={colors.text_tertiary} />
                  </View>
                </View>
                <Text style={[s.label, { color: colors.text_secondary }]}>Location *</Text>
                <TextInput testID="act-location-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.location} onChangeText={(v) => setForm({ ...form, location: v })} placeholder="e.g. Main Hall" placeholderTextColor={colors.text_tertiary} />
                <Text style={[s.label, { color: colors.text_secondary }]}>Category</Text>
                <View style={s.chipRow}>
                  {CATEGORIES.map((c) => (
                    <TouchableOpacity key={c} testID={`act-cat-${c}`} style={[s.chip, { backgroundColor: form.category === c ? colors.brand_primary : colors.surface_highlight, borderColor: colors.border }]} onPress={() => setForm({ ...form, category: c })}>
                      <Text style={[s.chipText, { color: form.category === c ? colors.brand_contrast : colors.text_secondary }]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity testID="submit-activity-btn" style={[s.submitBtn, { backgroundColor: colors.brand_primary }]} onPress={createActivity} disabled={saving}>
                  {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.submitBtnText, { color: colors.brand_contrast }]}>Create Activity</Text>}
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
  emptyText: { fontSize: 14 },
  actCard: { borderRadius: radius.lg, borderWidth: 1, borderLeftWidth: 3, padding: spacing.lg, marginBottom: spacing.md },
  actHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.sm },
  actIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  actInfo: { flex: 1 },
  actTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  catBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start' },
  catText: { fontSize: 11, fontWeight: '600' },
  actDesc: { fontSize: 13, lineHeight: 18, marginBottom: spacing.sm },
  actMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  metaText: { fontSize: 12, marginRight: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontSize: 15, marginBottom: spacing.lg },
  textarea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '600' },
  submitBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  submitBtnText: { fontSize: 16, fontWeight: '700' },
});
