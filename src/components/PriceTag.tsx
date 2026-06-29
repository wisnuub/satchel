import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';

interface Props {
  label: string;
  price: number | null;
  loading?: boolean;
  color?: string;
  formatPrice: (usd: number) => string;
}

export default function PriceTag({ label, price, loading, color = COLORS.priceGreen, formatPrice }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : price !== null ? (
        <Text style={[styles.price, { color }]}>{formatPrice(price)}</Text>
      ) : (
        <Text style={styles.na}>N/A</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'flex-end', gap: 2 },
  label: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  price: { fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  na: { color: COLORS.textMuted, fontSize: FONT.size.sm },
});
