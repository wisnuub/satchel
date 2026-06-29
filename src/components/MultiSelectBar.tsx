import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';

interface Props {
  count: number;
  totalValueDisplay: string;
  onQuickSell: () => void;
  onSellNow: () => void;
  onCancel: () => void;
}

export default function MultiSelectBar({ count, totalValueDisplay, onQuickSell, onSellNow, onCancel }: Props) {
  return (
    <View style={styles.bar}>
      <View style={styles.info}>
        <Text style={styles.count}>{count} selected</Text>
        <Text style={styles.total}>{totalValueDisplay}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.sellNowBtn} onPress={onSellNow}>
          <Text style={styles.sellNowText}>Sell Now</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickBtn} onPress={onQuickSell}>
          <Text style={styles.quickText}>⚡ Quick Sell</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border,
    padding: SPACING.md, gap: SPACING.sm,
  },
  info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { color: COLORS.text, fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  total: { color: COLORS.priceGreen, fontSize: FONT.size.sm, fontWeight: FONT.weight.bold },
  actions: { flexDirection: 'row', gap: SPACING.sm },
  cancelBtn: { flex: 1, padding: SPACING.sm, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  cancelText: { color: COLORS.textSecondary, fontSize: FONT.size.sm },
  sellNowBtn: { flex: 1, padding: SPACING.sm, borderRadius: RADIUS.sm, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.accent, alignItems: 'center' },
  sellNowText: { color: COLORS.accent, fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  quickBtn: { flex: 1, padding: SPACING.sm, borderRadius: RADIUS.sm, backgroundColor: COLORS.accent, alignItems: 'center' },
  quickText: { color: '#fff', fontSize: FONT.size.sm, fontWeight: FONT.weight.bold },
});
