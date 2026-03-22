import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, Linking, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { usePageFetch, useActionHandler, RefreshType, PageURI, Action } from '../../utils/AAPI';
import {
  Rss, Heart, Bookmark, X, ExternalLink, Tag,
  Lightbulb, BookOpen, Code, Palette, Dumbbell,
} from 'lucide-react-native';

const INTEREST_OPTIONS = [
  'robotics', 'coding', 'art', 'music', 'sports', 'reading', 'science',
  'mathematics', 'writing', 'photography', 'gaming', 'cooking', 'dance',
  'theater', 'debate', 'environment', 'history', 'languages', 'chess', 'astronomy',
];

const CATEGORY_ICONS: Record<string, any> = {
  hobby: Palette,
  academic: BookOpen,
  skill: Code,
  project: Lightbulb,
  inspiration: Dumbbell,
};

export default function FeedScreen() {
  const { colors, spacing, radius } = useTheme();
  const { data, loading, refetch } = usePageFetch(PageURI.STUDENT_FEED);
  const { execute } = useActionHandler();
  const [refreshing, setRefreshing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  const s = makeStyles(colors, spacing, radius);

  useEffect(() => {
    if (data?.interests) {
      setSelectedInterests(data.interests);
      if (data.interests.length === 0) setShowPicker(true);
    }
  }, [data?.interests]);

  const onRefresh = async () => { setRefreshing(true); await refetch(RefreshType.HARD_REFRESH); setRefreshing(false); };

  const saveInterests = async () => {
    try {
      await execute(Action.STUDENT_INTERESTS_UPDATE, { interests: selectedInterests });
      setShowPicker(false);
      refetch();
    } catch {
      Alert.alert('Error', 'Failed to save interests');
    }
  };

  const interact = async (itemId: string, action: 'viewed' | 'liked' | 'saved' | 'dismissed') => {
    try {
      await execute(Action.FEED_INTERACT, { item_id: itemId, action });
      if (action === 'dismissed') refetch();
    } catch {}
  };

  const toggleInterest = (interest: string) => {
    setSelectedInterests(prev =>
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest],
    );
  };

  const items = data?.items || [];

  return (
    <SafeAreaView style={s.safe}>
      {/* Interest Picker Modal */}
      <Modal visible={showPicker} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={[s.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[s.modalTitle, { color: colors.text_primary }]}>What are you interested in?</Text>
            <Text style={[s.modalSub, { color: colors.text_tertiary }]}>
              {"Pick topics you enjoy — we'll personalize your feed"}
            </Text>
            <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={s.tagsGrid}>
              {INTEREST_OPTIONS.map(interest => {
                const active = selectedInterests.includes(interest);
                return (
                  <TouchableOpacity key={interest} onPress={() => toggleInterest(interest)}
                    style={[s.tagChip, { backgroundColor: active ? colors.brand_primary : colors.background, borderColor: active ? colors.brand_primary : colors.border }]}>
                    <Text style={[s.tagText, { color: active ? colors.brand_contrast : colors.text_secondary }]}>{interest}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={s.modalActions}>
              {data?.interests?.length > 0 && (
                <TouchableOpacity onPress={() => setShowPicker(false)} style={[s.modalBtn, { borderColor: colors.border, borderWidth: 1 }]}>
                  <Text style={{ color: colors.text_secondary, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={saveInterests}
                style={[s.modalBtn, { backgroundColor: colors.brand_primary, flex: 1 }]}>
                <Text style={{ color: colors.brand_contrast, fontWeight: '600' }}>Save Interests</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <View style={[s.headerBar, { borderBottomColor: colors.border }]}>
        <Rss size={22} color={colors.brand_primary} />
        <Text style={[s.headerTitle, { color: colors.text_primary }]}>Discover</Text>
        <TouchableOpacity onPress={() => setShowPicker(true)}>
          <Tag size={20} color={colors.text_secondary} />
        </TouchableOpacity>
      </View>

      {/* Interest chips */}
      {selectedInterests.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
          {selectedInterests.map(interest => (
            <View key={interest} style={[s.interestChip, { backgroundColor: colors.brand_primary + '18' }]}>
              <Text style={[s.interestChipText, { color: colors.brand_primary }]}>{interest}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {loading ? (
        <View style={s.center}><ActivityIndicator color={colors.brand_primary} size="large" /></View>
      ) : (
        <ScrollView contentContainerStyle={s.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand_primary} />}>
          {items.length === 0 ? (
            <View style={s.emptyState}>
              <Rss size={48} color={colors.text_tertiary} />
              <Text style={[s.emptyTitle, { color: colors.text_primary }]}>No feed items yet</Text>
              <Text style={[s.emptySub, { color: colors.text_tertiary }]}>Select your interests and check back soon!</Text>
            </View>
          ) : (
            items.map((item: any) => {
              const CategoryIcon = CATEGORY_ICONS[item.category] || Lightbulb;
              return (
                <View key={item.item_id} style={[s.feedCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={s.feedHeader}>
                    <View style={[s.categoryBadge, { backgroundColor: colors.brand_primary + '15' }]}>
                      <CategoryIcon size={14} color={colors.brand_primary} />
                      <Text style={[s.categoryText, { color: colors.brand_primary }]}>{item.category}</Text>
                    </View>
                    {item.source === 'ai_generated' && (
                      <View style={[s.aiBadge, { backgroundColor: colors.info + '15' }]}>
                        <Text style={[s.aiText, { color: colors.info }]}>AI</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[s.feedTitle, { color: colors.text_primary }]}>{item.title}</Text>
                  <Text style={[s.feedDesc, { color: colors.text_secondary }]} numberOfLines={3}>{item.description}</Text>

                  {item.tags?.length > 0 && (
                    <View style={s.feedTags}>
                      {item.tags.slice(0, 4).map((tag: string) => (
                        <Text key={tag} style={[s.feedTag, { color: colors.text_tertiary, backgroundColor: colors.background }]}>#{tag}</Text>
                      ))}
                    </View>
                  )}

                  <View style={s.feedActions}>
                    <TouchableOpacity onPress={() => interact(item.item_id, item.user_interaction === 'liked' ? 'viewed' : 'liked')} style={s.feedActionBtn}>
                      <Heart size={18} color={item.user_interaction === 'liked' ? colors.error : colors.text_tertiary} fill={item.user_interaction === 'liked' ? colors.error : 'transparent'} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => interact(item.item_id, 'saved')} style={s.feedActionBtn}>
                      <Bookmark size={18} color={item.user_interaction === 'saved' ? colors.brand_primary : colors.text_tertiary} fill={item.user_interaction === 'saved' ? colors.brand_primary : 'transparent'} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => interact(item.item_id, 'dismissed')} style={s.feedActionBtn}>
                      <X size={18} color={colors.text_tertiary} />
                    </TouchableOpacity>
                    {item.url ? (
                      <TouchableOpacity onPress={() => { interact(item.item_id, 'viewed'); Linking.openURL(item.url); }} style={[s.feedActionBtn, { marginLeft: 'auto' }]}>
                        <ExternalLink size={18} color={colors.brand_primary} />
                        <Text style={{ fontSize: 12, color: colors.brand_primary, marginLeft: 4, fontWeight: '600' }}>Open</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, spacing: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xl3 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl3 },
  headerBar: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, gap: spacing.sm },
  headerTitle: { fontSize: 20, fontWeight: '800', flex: 1 },
  chipRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.xs },
  interestChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.full, marginRight: 6 },
  interestChipText: { fontSize: 12, fontWeight: '600' },
  feedCard: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.md },
  feedHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  categoryBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full, gap: 4 },
  categoryText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  aiBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  aiText: { fontSize: 10, fontWeight: '700' },
  feedTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  feedDesc: { fontSize: 13, lineHeight: 20, marginBottom: spacing.sm },
  feedTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm },
  feedTag: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, overflow: 'hidden' },
  feedActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  feedActionBtn: { flexDirection: 'row', alignItems: 'center', padding: 4 },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xl3 },
  emptyTitle: { fontSize: 18, fontWeight: '700', marginTop: spacing.lg },
  emptySub: { fontSize: 13, marginTop: spacing.xs, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.xl, paddingBottom: spacing.xl3 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  modalSub: { fontSize: 13, marginBottom: spacing.lg },
  tagsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tagChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, borderWidth: 1, marginBottom: 4 },
  tagText: { fontSize: 13, fontWeight: '500', textTransform: 'capitalize' },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  modalBtn: { paddingVertical: 14, paddingHorizontal: spacing.xl, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
});
