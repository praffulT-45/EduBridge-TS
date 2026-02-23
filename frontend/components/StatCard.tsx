import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface Props {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  accent?: string;
  testID?: string;
}

export default function StatCard({ label, value, icon, accent, testID }: Props) {
  const { colors, spacing, radius } = useTheme();
  const accentColor = accent || colors.brand_primary;

  return (
    <View testID={testID} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.lg }]}>
      <View style={[styles.iconBox, { backgroundColor: accentColor + '18' }]}>
        {icon}
      </View>
      <Text style={[styles.value, { color: colors.text_primary }]} numberOfLines={1}>{value}</Text>
      <Text style={[styles.label, { color: colors.text_tertiary }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    margin: 4,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
  },
});
