import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import { Plus, X, ChevronDown, User, Edit3, Trash2, Users, Search } from 'lucide-react-native';

const ROLES = ['student', 'parent', 'teacher', 'admin'];

export default function AdminUsers() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', subject: '', parent_id: '' });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = () => {
    setLoading(true);
    api.get('/api/users', token!).then(setUsers).catch(() => {}).finally(() => setLoading(false));
  };

  const openCreate = () => {
    setEditUser(null);
    setForm({ name: '', email: '', password: '', role: 'student', subject: '', parent_id: '' });
    setShowModal(true);
  };

  const openEdit = (user: any) => {
    setEditUser(user);
    setForm({
      name: user.name || '',
      email: user.email || '',
      password: '',
      role: user.role || 'student',
      subject: user.subject || '',
      parent_id: user.parent_id || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim()) {
      Alert.alert('Error', 'Name and email are required');
      return;
    }
    if (!editUser && !form.password.trim()) {
      Alert.alert('Error', 'Password is required for new users');
      return;
    }
    setSaving(true);
    try {
      if (editUser) {
        const updateData: any = { name: form.name, role: form.role };
        if (form.subject) updateData.subject = form.subject;
        if (form.parent_id) updateData.parent_id = form.parent_id;
        await api.put(`/api/users/${editUser.user_id}`, updateData, token!);
        Alert.alert('Success', 'User updated');
      } else {
        const createData: any = {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          school_id: 'any',
        };
        if (form.subject) createData.subject = form.subject;
        if (form.parent_id) createData.parent_id = form.parent_id;
        await api.post('/api/users', createData, token!);
        Alert.alert('Success', 'User created');
      }
      setShowModal(false);
      loadUsers();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (user: any) => {
    Alert.alert('Delete User', `Are you sure you want to delete ${user.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          await api.del(`/api/users/${user.user_id}`, token!);
          loadUsers();
        } catch (e: any) {
          Alert.alert('Error', e.message);
        }
      }},
    ]);
  };

  const s = makeStyles(colors, spacing, radius);
  const roleColor = (role: string) => {
    switch (role) {
      case 'student': return colors.info;
      case 'parent': return colors.success;
      case 'teacher': return colors.warning;
      case 'admin': return colors.error;
      default: return colors.text_tertiary;
    }
  };

  const filtered = users.filter((u) => {
    const matchRole = filterRole === 'all' || u.role === filterRole;
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    return matchRole && matchSearch;
  });

  const roleCounts = {
    all: users.length,
    student: users.filter(u => u.role === 'student').length,
    parent: users.filter(u => u.role === 'parent').length,
    teacher: users.filter(u => u.role === 'teacher').length,
    admin: users.filter(u => u.role === 'admin').length,
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <Text style={[s.pageTitle, { color: colors.text_primary }]}>Users</Text>
          <TouchableOpacity testID="create-user-btn" style={[s.addBtn, { backgroundColor: colors.brand_primary }]} onPress={openCreate}>
            <Plus size={18} color={colors.brand_contrast} />
            <Text style={[s.addBtnText, { color: colors.brand_contrast }]}>Add User</Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={[s.searchRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
          <Search size={16} color={colors.text_tertiary} />
          <TextInput testID="search-users" style={[s.searchInput, { color: colors.text_primary }]} value={search} onChangeText={setSearch} placeholder="Search users..." placeholderTextColor={colors.text_tertiary} />
        </View>

        {/* Role filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.lg }} contentContainerStyle={{ gap: spacing.sm }}>
          {['all', ...ROLES].map((r) => (
            <TouchableOpacity testID={`filter-${r}`} key={r} style={[s.filterChip, { backgroundColor: filterRole === r ? colors.brand_primary : colors.surface, borderColor: filterRole === r ? colors.brand_primary : colors.border }]} onPress={() => setFilterRole(r)}>
              <Text style={[s.filterText, { color: filterRole === r ? colors.brand_contrast : colors.text_secondary }]}>
                {r.charAt(0).toUpperCase() + r.slice(1)} ({(roleCounts as any)[r] || 0})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          filtered.length === 0 ? (
            <View style={s.empty}>
              <Users size={40} color={colors.text_tertiary} />
              <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No users found</Text>
            </View>
          ) : (
            filtered.map((user) => (
              <View key={user.user_id} testID={`user-${user.user_id}`} style={[s.userCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={s.userCardTop}>
                  <View style={[s.avatar, { backgroundColor: roleColor(user.role) }]}>
                    <Text style={s.avatarText}>{user.name?.charAt(0) || '?'}</Text>
                  </View>
                  <View style={s.userInfo}>
                    <Text style={[s.userName, { color: colors.text_primary }]}>{user.name}</Text>
                    <Text style={[s.userEmail, { color: colors.text_tertiary }]}>{user.email}</Text>
                    <View style={s.metaRow}>
                      <View style={[s.roleBadge, { backgroundColor: roleColor(user.role) + '18' }]}>
                        <Text style={[s.roleText, { color: roleColor(user.role) }]}>{user.role}</Text>
                      </View>
                      {user.subject && (
                        <View style={[s.subjectBadge, { backgroundColor: colors.surface_highlight }]}>
                          <Text style={[s.subjectText, { color: colors.text_secondary }]}>{user.subject}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={s.actionButtons}>
                    <TouchableOpacity testID={`edit-user-${user.user_id}`} style={[s.iconBtn, { backgroundColor: colors.info + '18' }]} onPress={() => openEdit(user)}>
                      <Edit3 size={14} color={colors.info} />
                    </TouchableOpacity>
                    <TouchableOpacity testID={`delete-user-${user.user_id}`} style={[s.iconBtn, { backgroundColor: colors.error + '18' }]} onPress={() => handleDelete(user)}>
                      <Trash2 size={14} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )
        )}
      </ScrollView>

      {/* Create/Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={[s.modalCard, { backgroundColor: colors.surface }]}>
              <View style={s.modalHeader}>
                <Text style={[s.modalTitle, { color: colors.text_primary }]}>{editUser ? 'Edit User' : 'Create User'}</Text>
                <TouchableOpacity testID="close-user-modal" onPress={() => setShowModal(false)}>
                  <X size={22} color={colors.text_secondary} />
                </TouchableOpacity>
              </View>
              <ScrollView>
                <Text style={[s.label, { color: colors.text_secondary }]}>Full Name *</Text>
                <TextInput testID="user-name-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="John Doe" placeholderTextColor={colors.text_tertiary} />

                {!editUser && (
                  <>
                    <Text style={[s.label, { color: colors.text_secondary }]}>Email *</Text>
                    <TextInput testID="user-email-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} placeholder="user@school.edu" placeholderTextColor={colors.text_tertiary} autoCapitalize="none" keyboardType="email-address" />

                    <Text style={[s.label, { color: colors.text_secondary }]}>Password *</Text>
                    <TextInput testID="user-password-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} placeholder="Min 6 characters" placeholderTextColor={colors.text_tertiary} secureTextEntry />
                  </>
                )}

                <Text style={[s.label, { color: colors.text_secondary }]}>Role</Text>
                <View style={s.roleGrid}>
                  {ROLES.map((r) => (
                    <TouchableOpacity key={r} testID={`role-${r}`} style={[s.roleChip, { backgroundColor: form.role === r ? roleColor(r) : colors.surface_highlight, borderColor: form.role === r ? roleColor(r) : colors.border }]} onPress={() => setForm({ ...form, role: r })}>
                      <Text style={[s.roleChipText, { color: form.role === r ? '#fff' : colors.text_secondary }]}>{r.charAt(0).toUpperCase() + r.slice(1)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {(form.role === 'teacher') && (
                  <>
                    <Text style={[s.label, { color: colors.text_secondary }]}>Subject (for teachers)</Text>
                    <TextInput testID="user-subject-input" style={[s.input, { backgroundColor: colors.surface_highlight, borderColor: colors.border, color: colors.text_primary }]} value={form.subject} onChangeText={(v) => setForm({ ...form, subject: v })} placeholder="e.g. Mathematics" placeholderTextColor={colors.text_tertiary} />
                  </>
                )}

                <TouchableOpacity testID="submit-user-btn" style={[s.submitBtn, { backgroundColor: colors.brand_primary }]} onPress={handleSubmit} disabled={saving}>
                  {saving ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.submitBtnText, { color: colors.brand_contrast }]}>{editUser ? 'Update User' : 'Create User'}</Text>}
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
  searchRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm, marginBottom: spacing.lg },
  searchInput: { flex: 1, fontSize: 15 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  filterText: { fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3, gap: spacing.md },
  emptyText: { fontSize: 14 },
  userCard: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md },
  userCardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '700' },
  userEmail: { fontSize: 12, marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 6, flexWrap: 'wrap' },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm },
  roleText: { fontSize: 11, fontWeight: '700' },
  subjectBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm },
  subjectText: { fontSize: 11, fontWeight: '500' },
  actionButtons: { gap: spacing.sm },
  iconBtn: { width: 32, height: 32, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: spacing.xl, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, fontSize: 15, marginBottom: spacing.lg },
  roleGrid: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  roleChip: { flex: 1, borderWidth: 1, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center' },
  roleChipText: { fontSize: 12, fontWeight: '600' },
  submitBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  submitBtnText: { fontSize: 16, fontWeight: '700' },
});
