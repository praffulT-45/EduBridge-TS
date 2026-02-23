import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import * as api from '../../utils/api';
import AnnouncementCard from '../../components/AnnouncementCard';
import { Search } from 'lucide-react-native';

export default function ParentAnnouncements() {
  const { colors, spacing, radius } = useTheme();
  const { token } = useAuth();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/api/announcements', token!).then(setAnnouncements).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const FILTERS = ['all', 'academic', 'fee', 'event', 'transport', 'general'];
  const filtered = announcements.filter((a) => {
    const matchCat = filter === 'all' || a.category === filter;
    const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.content.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const s = makeStyles(colors, spacing, radius);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll}>
        <Text style={[s.pageTitle, { color: colors.text_primary }]}>School Updates</Text>

        {/* Search */}
        <View style={[s.searchRow, { backgroundColor: colors.surface_highlight, borderColor: colors.border }]}>
          <Search size={16} color={colors.text_tertiary} />
          <TextInput testID="search-input" style={[s.searchInput, { color: colors.text_primary }]} value={search} onChangeText={setSearch} placeholder="Search announcements..." placeholderTextColor={colors.text_tertiary} />
        </View>

        {/* Category filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.lg }} contentContainerStyle={{ gap: spacing.sm }}>
          {FILTERS.map((f) => (
            <TouchableOpacity testID={`filter-${f}`} key={f} style={[s.filterChip, { backgroundColor: filter === f ? colors.brand_primary : colors.surface, borderColor: filter === f ? colors.brand_primary : colors.border }]} onPress={() => setFilter(f)}>
              <Text style={[s.filterText, { color: filter === f ? colors.brand_contrast : colors.text_secondary }]}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading ? <ActivityIndicator color={colors.brand_primary} style={{ marginTop: spacing.xl3 }} /> : (
          filtered.length === 0 ? (
            <View style={s.empty}>
              <Text style={[s.emptyText, { color: colors.text_tertiary }]}>No announcements found</Text>
            </View>
          ) : (
            filtered.map((a) => <AnnouncementCard key={a.ann_id} item={a} testID={`ann-${a.ann_id}`} />)
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  pageTitle: { fontSize: 24, fontWeight: '800', marginBottom: spacing.lg },
  searchRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm, marginBottom: spacing.lg },
  searchInput: { flex: 1, fontSize: 15 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.full, borderWidth: 1 },
  filterText: { fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyText: { fontSize: 14 },
});
