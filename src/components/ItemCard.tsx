import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import PriceTag from './PriceTag';
import type { SteamInventoryItem, SteamPriceData } from '../types/steam';

interface Props {
  item: SteamInventoryItem;
  priceData: SteamPriceData | null;
  skinportPrice: number | null;
  priceLoading: boolean;
  selected: boolean;
  multiSelectActive: boolean;
  onPress: () => void;
  onLongPress: () => void;
  formatPrice: (usd: number) => string;
}

export default function ItemCard({
  item, priceData, skinportPrice, priceLoading,
  selected, multiSelectActive, onPress, onLongPress, formatPrice,
}: Props) {
  const nameColor = item.name_color ? `#${item.name_color}` : COLORS.text;

  return (
    <TouchableOpacity
      style={[styles.card, selected && styles.cardSelected]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
      delayLongPress={400}
    >
      {multiSelectActive && (
        <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
          {selected && <Text style={styles.checkmark}>✓</Text>}
        </View>
      )}
      <Image source={{ uri: item.icon_url }} style={styles.icon} resizeMode="contain" />
      <View style={styles.info}>
        <Text style={[styles.name, { color: nameColor }]} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.type} numberOfLines={1}>{item.type}</Text>
        {item.amount > 1 && <Text style={styles.amount}>x{item.amount}</Text>}
      </View>
      <View style={styles.prices}>
        <PriceTag
          label="Steam"
          price={priceData?.lowest_price_usd ?? null}
          loading={priceLoading && !priceData}
          color={COLORS.priceGreen}
          formatPrice={formatPrice}
        />
        {skinportPrice !== null && (
          <PriceTag
            label="Skinport"
            price={skinportPrice}
            color={COLORS.priceSkinport}
            formatPrice={formatPrice}
          />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md,
    padding: SPACING.sm, marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: 'transparent',
  },
  cardSelected: { borderColor: COLORS.accent },
  checkbox: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: COLORS.textMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxSelected: { borderColor: COLORS.accent, backgroundColor: COLORS.accent },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: FONT.weight.bold },
  icon: { width: 64, height: 48 },
  info: { flex: 1 },
  name: { fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  type: { color: COLORS.textMuted, fontSize: FONT.size.xs, marginTop: 2 },
  amount: { color: COLORS.accent, fontSize: FONT.size.xs, marginTop: 2 },
  prices: { alignItems: 'flex-end', gap: SPACING.xs },
});
