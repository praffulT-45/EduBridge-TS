import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import AnnouncementCard from '../../components/AnnouncementCard';
import { Plus, X, ChevronDown } from 'lucide-react-native';

const PRIORITIES = ['normal', 'high', 'urgent'];
const CATEGORIES = ['general', 'academic', 'fee', 'event', 'transport'];

export default function AdminAnnouncements() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', priority: 'normal', category: 'general' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = () => {
    setLoading(true);
    api.get('/api/announcements', token!).then(setAnnouncements).catch(() => {}).finally(() => setLoading(false));
  };

  const createAnnouncement = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      Alert.alert('Error', 'Title and content are required');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/announcements', form, token!);
      setShowModal(false);
      setForm({ title: '', content: '', priority: 'normal', category: 'general' });
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteAnn = (annId: string) => {
    Alert.alert('Delete', 'Delete this announcement?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await api.del(`/api/announcements/${annId}`, token!).catch(() => {});
        loadData();
      }},
    ]);
  };

  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <Text style={[s.pageTitle, { color: colors.text_primary }]}>Announcements</Text>
          <TouchableOpacity testID="create-ann-btn" style={[s.addBtn, { backgroundColor: colors.brand_primary }]} onPress={() => setShowModal(true)}>
            <Plus size={18} color={colors.brand_contrast} />
            <Text style={[s.addBtnText, { color: colors.brand_contrast }]}>New</Text>
          </TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          announcements.length === 0 ? (
            <View style={s.empty}><Text style={[s.emptyText, { color: colors.text_tertiary }]}>No announcements yet</Text></View>
          ) : (
            announcements.map((a) => (
              <View key={a.ann_id}>
                <AnnouncementCard item={a} testID={`ann-${a.ann_id}`} />
                <TouchableOpacity testID={`delete-ann-${a.ann_id}`} style={[s.deleteBtn, { borderColor: colors.error + '40' }]} onPress={() => deleteAnn(a.ann_id)}>
                  <Text style={[s.deleteBtnText, { color: colors.error }]}>Delete</Text>
                </TouchableOpacity>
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
                <Text style={[s.modalTitle, { color: colors.text_primary }]}>New Announcement</Text>
                <TouchableOpacity testID="close-ann-modal" onPress={() => setShowModal(false)}>
                  <X size={22} color={colors.text_secondary} />
                </TouchableOpacity>
              </View>
              <ScrollView>
                <Text style={[s.label, { color: colors.text_secondary }]}>Title *</Text>
                <TextInput testID="ann-title-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="Announcement title" placeholderTextColor={colors.text_tertiary} />
                <Text style={[s.label, { color: colors.text_secondary }]}>Content *</Text>
                <TextInput testID="ann-content-input" style={[s.input, s.textarea, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.content} onChangeText={(v) => setForm({ ...form, content: v })} placeholder="Write the announcement..." placeholderTextColor={colors.text_tertiary} multiline numberOfLines={4} />
                <Text style={[s.label, { color: colors.text_secondary }]}>Priority</Text>
                <View style={s.chipRow}>
                  {PRIORITIES.map((p) => (
                    <TouchableOpacity key={p} testID={`priority-${p}`} style={[s.chip, { backgroundColor: form.priority === p ? colors.brand_primary : colors.surface_highlight, borderColor: colors.border }]} onPress={() => setForm({ ...form, priority: p })}>
                      <Text style={[s.chipText, { color: form.priority === p ? colors.brand_contrast : colors.text_secondary }]}>{p}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={[s.label, { color: colors.text_secondary }]}>Category</Text>
                <View style={s.chipRow}>
                  {CATEGORIES.map((c) => (
                    <TouchableOpacity key={c} testID={`category-${c}`} style={[s.chip, { backgroundColor: form.category === c ? colors.brand_primary : colors.surface_highlight, borderColor: colors.border }]} onPress={() => setForm({ ...form, category: c })}>
                      <Text style={[s.chipText, { color: form.category === c ? colors.brand_contrast : colors.text_secondary }]}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity testID="submit-ann-btn" style={[s.submitBtn, { backgroundColor: colors.brand_primary }]} onPress={createAnnouncement} disabled={saving}>
                  {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.submitBtnText, { color: colors.brand_contrast }]}>Post Announcement</Text>}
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
  deleteBtn: { borderWidth: 1, borderRadius: radius.sm, paddingVertical: 6, alignItems: 'center', marginBottom: spacing.md, marginTop: -4 },
  deleteBtnText: { fontSize: 12, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontSize: 15, marginBottom: spacing.lg },
  textarea: { height: 100, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '600' },
  submitBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  submitBtnText: { fontSize: 16, fontWeight: '700' },
});
