import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { GraduationCap, User, Mail, Lock, ChevronDown } from 'lucide-react-native';
import { usePublicPageFetch, PageURI } from '../../utils/AAPI';
import { ALL_USER_ROLES, type UserRoleValue } from '@edubridge/aapi-models';

const ROLES = ALL_USER_ROLES;

export default function Register() {
  const { colors, spacing, radius } = useTheme();
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRoleValue>('student');
  const [schoolId, setSchoolId] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRoles, setShowRoles] = useState(false);
  const [showSchools, setShowSchools] = useState(false);

  const { data: schoolsRaw } = usePublicPageFetch<any>(PageURI.SCHOOLS);
  const schools: any[] = schoolsRaw?.schools ?? schoolsRaw ?? [];

  const s = styles(colors, spacing, radius);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim() || !schoolId) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password, role, school_id: schoolId });
    } catch (e: any) {
      Alert.alert('Registration Failed', e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const selectedSchool = schools.find((s) => s.school_id === schoolId);

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.header}>
            <View style={[s.logoBox, { backgroundColor: colors.brand_primary }]}>
              <GraduationCap size={28} color={colors.brand_contrast} />
            </View>
            <Text style={[s.title, { color: colors.text_primary }]}>Create Account</Text>
            <Text style={[s.sub, { color: colors.text_tertiary }]}>Join your school community</Text>
          </View>

          <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* Name */}
            <View style={s.group}>
              <Text style={[s.label, { color: colors.text_secondary }]}>Full Name</Text>
              <View style={[s.inputRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
                <User size={16} color={colors.text_tertiary} />
                <TextInput testID="name-input" style={[s.input, { color: colors.text_primary }]} value={name} onChangeText={setName} placeholder="Alex Johnson" placeholderTextColor={colors.text_tertiary} />
              </View>
            </View>

            {/* Email */}
            <View style={s.group}>
              <Text style={[s.label, { color: colors.text_secondary }]}>Email</Text>
              <View style={[s.inputRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
                <Mail size={16} color={colors.text_tertiary} />
                <TextInput testID="reg-email-input" style={[s.input, { color: colors.text_primary }]} value={email} onChangeText={setEmail} placeholder="you@school.edu" placeholderTextColor={colors.text_tertiary} autoCapitalize="none" keyboardType="email-address" />
              </View>
            </View>

            {/* Password */}
            <View style={s.group}>
              <Text style={[s.label, { color: colors.text_secondary }]}>Password</Text>
              <View style={[s.inputRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
                <Lock size={16} color={colors.text_tertiary} />
                <TextInput testID="reg-password-input" style={[s.input, { color: colors.text_primary }]} value={password} onChangeText={setPassword} placeholder="Min 6 characters" placeholderTextColor={colors.text_tertiary} secureTextEntry />
              </View>
            </View>

            {/* Role selector */}
            <View style={s.group}>
              <Text style={[s.label, { color: colors.text_secondary }]}>I am a...</Text>
              <TouchableOpacity testID="role-selector" style={[s.selector, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]} onPress={() => setShowRoles(!showRoles)}>
                <Text style={[s.selectorText, { color: colors.text_primary }]}>{role.charAt(0).toUpperCase() + role.slice(1)}</Text>
                <ChevronDown size={16} color={colors.text_tertiary} />
              </TouchableOpacity>
              {showRoles && (
                <View style={[s.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {ROLES.map((r) => (
                    <TouchableOpacity key={r} style={[s.dropItem, role === r && { backgroundColor: colors.brand_primary + '18' }]} onPress={() => { setRole(r); setShowRoles(false); }}>
                      <Text style={[s.dropItemText, { color: role === r ? colors.brand_primary : colors.text_primary }]}>{r.charAt(0).toUpperCase() + r.slice(1)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* School selector */}
            <View style={s.group}>
              <Text style={[s.label, { color: colors.text_secondary }]}>School</Text>
              <TouchableOpacity testID="school-selector" style={[s.selector, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]} onPress={() => setShowSchools(!showSchools)}>
                <Text style={[s.selectorText, { color: schoolId ? colors.text_primary : colors.text_tertiary }]}>{selectedSchool?.name || 'Select your school'}</Text>
                <ChevronDown size={16} color={colors.text_tertiary} />
              </TouchableOpacity>
              {showSchools && (
                <View style={[s.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  {schools.length === 0 ? (
                    <Text style={[s.dropItemText, { color: colors.text_tertiary, padding: 12 }]}>No schools found. Load demo data from login screen first.</Text>
                  ) : schools.map((sch) => (
                    <TouchableOpacity key={sch.school_id} style={[s.dropItem, schoolId === sch.school_id && { backgroundColor: colors.brand_primary + '18' }]} onPress={() => { setSchoolId(sch.school_id); setShowSchools(false); }}>
                      <Text style={[s.dropItemText, { color: schoolId === sch.school_id ? colors.brand_primary : colors.text_primary }]}>{sch.name}</Text>
                      <Text style={[s.dropSub, { color: colors.text_tertiary }]}>{sch.address}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <TouchableOpacity testID="register-btn" style={[s.btn, { backgroundColor: colors.brand_primary }]} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.btnText, { color: colors.brand_contrast }]}>Create Account</Text>}
            </TouchableOpacity>
          </View>

          <TouchableOpacity testID="login-link" onPress={() => router.replace('/(auth)/login' as any)} style={s.switchRow}>
            <Text style={[s.switchText, { color: colors.text_secondary }]}>Already have an account? </Text>
            <Text style={[s.switchLink, { color: colors.brand_primary }]}>Sign In</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (_colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  header: { alignItems: 'center', paddingVertical: spacing.xl },
  logoBox: { width: 56, height: 56, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  title: { fontSize: 24, fontWeight: '800' },
  sub: { fontSize: 14, marginTop: 4 },
  card: { borderWidth: 1, borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  group: { marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.sm },
  input: { flex: 1, fontSize: 15 },
  selector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  selectorText: { fontSize: 15 },
  dropdown: { borderWidth: 1, borderRadius: radius.md, marginTop: spacing.xs, overflow: 'hidden' },
  dropItem: { padding: spacing.md },
  dropItemText: { fontSize: 14, fontWeight: '500' },
  dropSub: { fontSize: 11, marginTop: 2 },
  btn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { fontSize: 16, fontWeight: '700' },
  switchRow: { flexDirection: 'row', justifyContent: 'center' },
  switchText: { fontSize: 14 },
  switchLink: { fontSize: 14, fontWeight: '700' },
});
