import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

interface Props {
  progress: number; // 0-100
  color?: string;
  height?: number;
  showLabel?: boolean;
  label?: string;
}

export default function ProgressBar({ progress, color, height = 8, showLabel = false, label }: Props) {
  const { colors } = useTheme();
  const barColor = color || colors.brand_primary;
  const pct = Math.min(100, Math.max(0, progress));

  return (
    <View>
      {(showLabel || label) && (
        <View style={styles.row}>
          {label && <Text style={[styles.labelText, { color: colors.text_secondary }]}>{label}</Text>}
          {showLabel && <Text style={[styles.pctText, { color: barColor }]}>{pct}%</Text>}
        </View>
      )}
      <View style={[styles.track, { height, backgroundColor: colors.surface_highlight, borderRadius: height }]}>
        <View style={[styles.fill, { width: `${pct}%`, height, backgroundColor: barColor, borderRadius: height }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden' },
  fill: {},
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  labelText: { fontSize: 13, fontWeight: '500' },
  pctText: { fontSize: 13, fontWeight: '700' },
});
