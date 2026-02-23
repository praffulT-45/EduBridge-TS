import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import { Moon, Sun, User, LogOut, GraduationCap, Palette, ChevronRight, Shield } from 'lucide-react-native';

const BRAND_PRESETS = [
  { name: 'Indigo', primary: '#4F46E5', secondary: '#818CF8' },
  { name: 'Emerald', primary: '#059669', secondary: '#34D399' },
  { name: 'Rose', primary: '#E11D48', secondary: '#FB7185' },
  { name: 'Amber', primary: '#D97706', secondary: '#FCD34D' },
  { name: 'Violet', primary: '#7C3AED', secondary: '#A78BFA' },
  { name: 'Sky', primary: '#0284C7', secondary: '#38BDF8' },
];

export default function StudentSettings() {
  const { colors, isDark, toggleTheme, setBrandColors, spacing, radius } = useTheme();
  const { user, school, logout } = useAuth();
  const router = useRouter();
  const [selectedBrand, setSelectedBrand] = useState(school?.brand_primary || '#4F46E5');

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        await logout();
        router.replace('/(auth)/login' as any);
      }},
    ]);
  };

  const applyBrand = (preset: typeof BRAND_PRESETS[0]) => {
    setSelectedBrand(preset.primary);
    setBrandColors(preset.primary, preset.secondary);
  };

  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>Settings</Text>

        {/* Profile card */}
        <View style={[s.profileCard, { backgroundColor: colors.brand_primary }]}>
          <View style={[s.avatar, { backgroundColor: colors.brand_contrast + '20' }]}>
            <Text style={[s.avatarText, { color: colors.brand_contrast }]}>{user?.name?.charAt(0) || '?'}</Text>
          </View>
          <View>
            <Text style={[s.profileName, { color: colors.brand_contrast }]}>{user?.name}</Text>
            <Text style={[s.profileEmail, { color: colors.brand_contrast + 'CC' }]}>{user?.email}</Text>
            <View style={[s.roleBadge, { backgroundColor: colors.brand_contrast + '20' }]}>
              <Text style={[s.roleText, { color: colors.brand_contrast }]}>{user?.role?.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        {/* School info */}
        <View style={[s.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.sectionHeader}>
            <GraduationCap size={16} color={colors.brand_primary} />
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>School</Text>
          </View>
          <Text style={[s.schoolName, { color: colors.text_primary }]}>{school?.name}</Text>
          <Text style={[s.schoolId, { color: colors.text_tertiary }]}>ID: {school?.school_id}</Text>
        </View>

        {/* Appearance */}
        <View style={[s.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.sectionHeader}>
            <Palette size={16} color={colors.brand_primary} />
            <Text style={[s.sectionTitle, { color: colors.text_primary }]}>Appearance</Text>
          </View>

          {/* Dark mode toggle */}
          <View style={s.settingRow} testID="dark-mode-row">
            <View style={s.settingLeft}>
              {isDark ? <Moon size={18} color={colors.text_secondary} /> : <Sun size={18} color={colors.text_secondary} />}
              <Text style={[s.settingLabel, { color: colors.text_primary }]}>{isDark ? 'Dark Mode' : 'Light Mode'}</Text>
            </View>
            <Switch testID="dark-mode-toggle" value={isDark} onValueChange={toggleTheme} trackColor={{ false: colors.border, true: colors.brand_primary }} thumbColor={'#fff'} />
          </View>

          {/* Brand color presets */}
          <Text style={[s.brandLabel, { color: colors.text_secondary }]}>Brand Theme</Text>
          <View style={s.brandGrid}>
            {BRAND_PRESETS.map((preset) => (
              <TouchableOpacity testID={`brand-${preset.name}`} key={preset.name} style={[s.brandChip, { backgroundColor: preset.primary, borderWidth: selectedBrand === preset.primary ? 3 : 0, borderColor: '#fff' }]} onPress={() => applyBrand(preset)}>
                <Text style={s.brandName}>{preset.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity testID="logout-btn" style={[s.logoutBtn, { backgroundColor: colors.error + '18', borderColor: colors.error + '40' }]} onPress={handleLogout}>
          <LogOut size={18} color={colors.error} />
          <Text style={[s.logoutText, { color: colors.error }]}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={[s.version, { color: colors.text_tertiary }]}>EduBridge MVP v1.0.0 · Multi-tenant</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg },
  profileCard: { borderRadius: radius.xl, padding: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginBottom: spacing.lg },
  avatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 24, fontWeight: '800' },
  profileName: { fontSize: 18, fontWeight: '700' },
  profileEmail: { fontSize: 13, marginTop: 2 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full, marginTop: 6, alignSelf: 'flex-start' },
  roleText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  section: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  schoolName: { fontSize: 15, fontWeight: '600' },
  schoolId: { fontSize: 12, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  settingLabel: { fontSize: 15, fontWeight: '500' },
  brandLabel: { fontSize: 13, fontWeight: '600', marginBottom: spacing.sm, marginTop: spacing.sm },
  brandGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  brandChip: { width: 72, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 11, fontWeight: '700', color: '#fff' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: 1, paddingVertical: 14, marginBottom: spacing.lg },
  logoutText: { fontSize: 15, fontWeight: '700' },
  version: { fontSize: 11, textAlign: 'center' },
});
