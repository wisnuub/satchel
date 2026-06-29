import React, { useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, SafeAreaView,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { useInventory } from '../hooks/useInventory';
import { usePrices } from '../hooks/usePrices';
import { useMultiSelect } from '../hooks/useMultiSelect';
import { fetchSkinportPrices, getSkinportPrice } from '../api/skinport';
import { fetchSteamPrice } from '../api/steam';
import ItemCard from '../components/ItemCard';
import MultiSelectBar from '../components/MultiSelectBar';
import { COLORS, FONT, SPACING } from '../utils/theme';
import type { RootStackParams } from '../navigation/types';
import type { SteamInventoryItem, CartItem } from '../types/steam';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParams, 'Inventory'>;
  route: RouteProp<RootStackParams, 'Inventory'>;
};

export default function InventoryScreen({ navigation, route }: Props) {
  const { game } = route.params;
  const { settings, formatPrice } = useApp();
  const { items, loading, error, load } = useInventory(settings.steamId, game.id);
  const { prices, loadedCount, loadPrices, abort } = usePrices(game.id);
  const multiSelect = useMultiSelect();

  useEffect(() => { load(); fetchSkinportPrices(game.id); }, []);
  useEffect(() => { if (items.length > 0) loadPrices(items); }, [items]);

  const totalValue = useMemo(() => {
    let sum = 0;
    for (const item of items) {
      const p = prices[item.market_hash_name];
      if (p) sum += p.lowest_price_usd * item.amount;
    }
    return sum;
  }, [items, prices]);

  const selectedItems = useMemo(
    () => items.filter(i => multiSelect.selected.has(i.assetid)),
    [items, multiSelect.selected],
  );

  const selectedTotal = useMemo(() => {
    let sum = 0;
    for (const item of selectedItems) {
      const p = prices[item.market_hash_name];
      if (p) sum += p.lowest_price_usd * item.amount;
    }
    return sum;
  }, [selectedItems, prices]);

  function handleItemPress(item: SteamInventoryItem) {
    if (multiSelect.active) {
      multiSelect.toggle(item.assetid);
      return;
    }
    navigation.navigate('SellModal', { item });
  }

  async function handleQuickSell() {
    if (!settings.quickSellWarningDismissed) {
      Alert.alert(
        '⚡ Quick Sell',
        `This will immediately list ${multiSelect.count} item(s) at the current lowest Steam Market price.\n\nPrices can change at any time. Satchel is not responsible for losses from price changes.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Got it, never show again',
            onPress: () => {
              navigateToQuickSellCart();
            },
          },
          { text: 'Confirm', onPress: navigateToQuickSellCart },
        ],
      );
    } else {
      navigateToQuickSellCart();
    }
  }

  function navigateToQuickSellCart() {
    const cartItems: CartItem[] = selectedItems.map(item => ({
      item,
      priceUsd: prices[item.market_hash_name]?.lowest_price_usd ?? 0,
    }));
    multiSelect.clear();
    navigation.navigate('CartScreen', { items: cartItems, quickSell: true });
  }

  function handleSellNow() {
    const cartItems: CartItem[] = selectedItems.map(item => ({
      item,
      priceUsd: prices[item.market_hash_name]?.lowest_price_usd ?? 0,
    }));
    multiSelect.clear();
    navigation.navigate('CartScreen', { items: cartItems, quickSell: false });
  }

  const priceLoadedCount = Object.keys(prices).length;
  const totalItems = [...new Set(items.map(i => i.market_hash_name))].length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { abort(); navigation.goBack(); }} style={styles.back}>
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{game.label}</Text>
      </View>

      <View style={styles.valueBanner}>
        <View>
          <Text style={styles.valueLbl}>Total Value</Text>
          <Text style={styles.valueAmount}>{formatPrice(totalValue)}</Text>
        </View>
        <View style={styles.valueRight}>
          <Text style={styles.itemCount}>{items.length} items</Text>
          {priceLoadedCount < totalItems && totalItems > 0 && (
            <Text style={styles.priceProgress}>{priceLoadedCount}/{totalItems} priced</Text>
          )}
        </View>
      </View>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.loadingText}>Loading inventory...</Text>
        </View>
      )}
      {error && (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
      {!loading && !error && (
        <FlatList
          data={items}
          keyExtractor={i => i.assetid}
          contentContainerStyle={styles.list}
          onRefresh={() => { load(); fetchSkinportPrices(game.id); }}
          refreshing={loading}
          renderItem={({ item }) => (
            <ItemCard
              item={item}
              priceData={prices[item.market_hash_name] ?? null}
              skinportPrice={getSkinportPrice(game.id, item.market_hash_name)}
              priceLoading={!prices[item.market_hash_name]}
              selected={multiSelect.isSelected(item.assetid)}
              multiSelectActive={multiSelect.active}
              onPress={() => handleItemPress(item)}
              onLongPress={() => multiSelect.enter(item.assetid)}
              formatPrice={formatPrice}
            />
          )}
        />
      )}

      {multiSelect.active && (
        <MultiSelectBar
          count={multiSelect.count}
          totalValueDisplay={formatPrice(selectedTotal)}
          onQuickSell={handleQuickSell}
          onSellNow={handleSellNow}
          onCancel={multiSelect.clear}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, backgroundColor: COLORS.surface, gap: SPACING.md },
  back: { padding: SPACING.xs },
  backText: { color: COLORS.accent, fontSize: FONT.size.lg },
  title: { color: COLORS.text, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold },
  valueBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt, padding: SPACING.md,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  valueLbl: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  valueAmount: { color: COLORS.priceGreen, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold },
  valueRight: { alignItems: 'flex-end' },
  itemCount: { color: COLORS.textSecondary, fontSize: FONT.size.sm },
  priceProgress: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  list: { padding: SPACING.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md },
  loadingText: { color: COLORS.textSecondary, fontSize: FONT.size.md },
  errorText: { color: COLORS.danger, fontSize: FONT.size.md, textAlign: 'center', paddingHorizontal: SPACING.lg },
  retryBtn: { backgroundColor: COLORS.accent, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: FONT.weight.bold },
});
