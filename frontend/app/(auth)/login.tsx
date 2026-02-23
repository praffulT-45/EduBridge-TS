import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { GraduationCap, Mail, Lock, Eye, EyeOff } from 'lucide-react-native';
import * as api from '../../utils/api';

export default function Login() {
  const { colors, spacing, radius } = useTheme();
  const { login, user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace(`/(${user.role})` as any);
    }
  }, [user]);
  const s = styles(colors, spacing, radius);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password.trim());
      router.replace('/' as any);
    } catch (e: any) {
      Alert.alert('Login Failed', e.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      const res = await api.post('/api/seed', {});
      Alert.alert('Demo Data Ready!', `Accounts created:\n\nStudent: alex@riverside.edu\nParent: robert@riverside.edu\nTeacher: emily@riverside.edu\nAdmin: sarah@riverside.edu\n\nPassword for all: pass123`);
    } catch (e: any) {
      Alert.alert('Info', e.message || 'Seeding failed');
    } finally {
      setSeeding(false);
    }
  };

  const handleGoogleLogin = () => {
    if (Platform.OS !== 'web') {
      Alert.alert('Google Login', 'Google login is available on the web preview. Use email/password for mobile.');
      return;
    }
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const quickLogin = (em: string) => {
    setEmail(em);
    setPassword('pass123');
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={s.header}>
            <View style={[s.logoBox, { backgroundColor: colors.brand_primary }]}>
              <GraduationCap size={28} color={colors.brand_contrast} />
            </View>
            <Text style={[s.appName, { color: colors.text_primary }]}>EduBridge</Text>
            <Text style={[s.tagline, { color: colors.text_tertiary }]}>Connecting Schools, Students & Families</Text>
          </View>

          {/* Form */}
          <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.cardTitle, { color: colors.text_primary }]}>Sign In</Text>

            <View style={s.inputGroup}>
              <Text style={[s.label, { color: colors.text_secondary }]}>Email</Text>
              <View style={[s.inputRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
                <Mail size={16} color={colors.text_tertiary} />
                <TextInput
                  testID="email-input"
                  style={[s.input, { color: colors.text_primary }]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="your@school.edu"
                  placeholderTextColor={colors.text_tertiary}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            </View>

            <View style={s.inputGroup}>
              <Text style={[s.label, { color: colors.text_secondary }]}>Password</Text>
              <View style={[s.inputRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
                <Lock size={16} color={colors.text_tertiary} />
                <TextInput
                  testID="password-input"
                  style={[s.input, { color: colors.text_primary }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.text_tertiary}
                  secureTextEntry={!showPw}
                />
                <TouchableOpacity onPress={() => setShowPw(!showPw)} testID="toggle-password">
                  {showPw ? <EyeOff size={16} color={colors.text_tertiary} /> : <Eye size={16} color={colors.text_tertiary} />}
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity testID="login-btn" style={[s.primaryBtn, { backgroundColor: colors.brand_primary }]} onPress={handleLogin} disabled={loading}>
              {loading ? <ActivityIndicator color={colors.brand_contrast} /> : <Text style={[s.primaryBtnText, { color: colors.brand_contrast }]}>Sign In</Text>}
            </TouchableOpacity>

            <View style={s.divider}>
              <View style={[s.divLine, { backgroundColor: colors.border }]} />
              <Text style={[s.divText, { color: colors.text_tertiary }]}>or</Text>
              <View style={[s.divLine, { backgroundColor: colors.border }]} />
            </View>

            <TouchableOpacity testID="google-login-btn" style={[s.googleBtn, { borderColor: colors.border, backgroundColor: colors.surface_highlight }]} onPress={handleGoogleLogin}>
              <Text style={[s.googleText, { color: colors.text_primary }]}>🔵  Continue with Google</Text>
            </TouchableOpacity>
          </View>

          {/* Register link */}
          <TouchableOpacity testID="register-link" onPress={() => router.push('/(auth)/register' as any)} style={s.switchRow}>
            <Text style={[s.switchText, { color: colors.text_secondary }]}>Don't have an account? </Text>
            <Text style={[s.switchLink, { color: colors.brand_primary }]}>Register</Text>
          </TouchableOpacity>

          {/* Quick access */}
          <View style={[s.quickAccess, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.qaTitle, { color: colors.text_secondary }]}>Quick Demo Access</Text>
            <View style={s.qaGrid}>
              {[
                { label: 'Student', email: 'alex@riverside.edu', color: colors.info },
                { label: 'Parent', email: 'robert@riverside.edu', color: colors.success },
                { label: 'Teacher', email: 'emily@riverside.edu', color: colors.warning },
                { label: 'Admin', email: 'sarah@riverside.edu', color: colors.error },
              ].map((item) => (
                <TouchableOpacity testID={`quick-${item.label.toLowerCase()}`} key={item.label} style={[s.qaChip, { backgroundColor: item.color + '18', borderColor: item.color + '40' }]} onPress={() => quickLogin(item.email)}>
                  <Text style={[s.qaChipText, { color: item.color }]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity testID="seed-btn" style={[s.seedBtn, { borderColor: colors.brand_primary }]} onPress={handleSeedData} disabled={seeding}>
              {seeding ? <ActivityIndicator size="small" color={colors.brand_primary} /> : <Text style={[s.seedText, { color: colors.brand_primary }]}>🌱 Load Demo Data</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  header: { alignItems: 'center', paddingVertical: spacing.xl2 },
  logoBox: { width: 64, height: 64, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  appName: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: 14, marginTop: 4, textAlign: 'center' },
  card: { borderWidth: 1, borderRadius: radius.xl, padding: spacing.xl, marginBottom: spacing.lg },
  cardTitle: { fontSize: 20, fontWeight: '700', marginBottom: spacing.lg },
  inputGroup: { marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.sm },
  input: { flex: 1, fontSize: 15 },
  primaryBtn: { borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center', marginTop: spacing.sm },
  primaryBtnText: { fontSize: 16, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.lg },
  divLine: { flex: 1, height: 1 },
  divText: { fontSize: 13 },
  googleBtn: { borderWidth: 1, borderRadius: radius.lg, paddingVertical: 14, alignItems: 'center' },
  googleText: { fontSize: 15, fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: spacing.lg },
  switchText: { fontSize: 14 },
  switchLink: { fontSize: 14, fontWeight: '700' },
  quickAccess: { borderWidth: 1, borderRadius: radius.xl, padding: spacing.lg },
  qaTitle: { fontSize: 12, fontWeight: '600', marginBottom: spacing.md, textTransform: 'uppercase', letterSpacing: 0.5 },
  qaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  qaChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1 },
  qaChipText: { fontSize: 13, fontWeight: '600' },
  seedBtn: { borderWidth: 1.5, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center', borderStyle: 'dashed' },
  seedText: { fontSize: 13, fontWeight: '600' },
});
