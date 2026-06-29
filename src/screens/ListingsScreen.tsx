import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, SafeAreaView,
  TouchableOpacity, Image, ActivityIndicator, Alert,
} from 'react-native';
import { fetchActiveListings, cancelListing } from '../api/steam';
import { useSteamBridge } from '../context/SteamBridgeContext';
import { cacheClear } from '../utils/cache';
import { useApp } from '../context/AppContext';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { SteamListing } from '../types/steam';

export default function ListingsScreen() {
  const { formatPrice, isLoggedIn } = useApp();
  const bridge = useSteamBridge();
  const [listings, setListings] = useState<SteamListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState<Set<string>>(new Set());

  async function load() {
    setLoading(true);
    try {
      const data = await fetchActiveListings(bridge);
      setListings(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCancel(listing: SteamListing) {
    Alert.alert(
      'Cancel listing',
      `Remove "${listing.asset.name}" from the market?`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Cancel listing', style: 'destructive',
          onPress: async () => {
            setCancelling(prev => new Set([...prev, listing.listingid]));
            try {
              await cancelListing(listing.listingid, bridge);
              await cacheClear('mylistings');
              setListings(prev => prev.filter(l => l.listingid !== listing.listingid));
            } catch (e: unknown) {
              Alert.alert('Error', e instanceof Error ? e.message : 'Failed to cancel');
            } finally {
              setCancelling(prev => { const n = new Set(prev); n.delete(listing.listingid); return n; });
            }
          },
        },
      ],
    );
  }

  if (!isLoggedIn) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Sign in to view your active listings</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Active Listings</Text>
        <TouchableOpacity onPress={() => { cacheClear('mylistings'); load(); }} disabled={loading}>
          <Text style={styles.refresh}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {loading && listings.length === 0 && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      )}

      {!loading && listings.length === 0 && (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No active listings</Text>
        </View>
      )}

      <FlatList
        data={listings}
        keyExtractor={l => l.listingid}
        contentContainerStyle={styles.list}
        onRefresh={load}
        refreshing={loading}
        renderItem={({ item }) => {
          const youReceiveUsd = item.price / 100;
          const buyerPaysUsd = item.buyer_pays / 100;
          const isCancelling = cancelling.has(item.listingid);

          return (
            <View style={styles.card}>
              <Image
                source={{ uri: `https://community.cloudflare.steamstatic.com/economy/image/${item.asset.icon_url}` }}
                style={styles.icon}
                resizeMode="contain"
              />
              <View style={styles.info}>
                <Text style={styles.itemName} numberOfLines={1}>{item.asset.name}</Text>
                <Text style={styles.itemType} numberOfLines={1}>{item.asset.type}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.youReceive}>You receive: {formatPrice(youReceiveUsd)}</Text>
                  <Text style={styles.buyerPays}>Buyer pays: {formatPrice(buyerPaysUsd)}</Text>
                </View>
                <Text style={styles.date}>
                  Listed {new Date(item.time_created * 1000).toLocaleDateString()}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.cancelBtn, isCancelling && styles.cancelBtnDisabled]}
                onPress={() => handleCancel(item)}
                disabled={isCancelling}
              >
                {isCancelling
                  ? <ActivityIndicator size="small" color={COLORS.danger} />
                  : <Text style={styles.cancelText}>Cancel</Text>}
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: SPACING.lg, paddingTop: SPACING.xl, backgroundColor: COLORS.surface,
  },
  title: { color: COLORS.text, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold },
  refresh: { color: COLORS.accent, fontSize: FONT.size.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: COLORS.textMuted, fontSize: FONT.size.md },
  list: { padding: SPACING.md, gap: SPACING.sm },
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md, padding: SPACING.sm },
  icon: { width: 64, height: 48 },
  info: { flex: 1, gap: 2 },
  itemName: { color: COLORS.text, fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  itemType: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  priceRow: { flexDirection: 'row', gap: SPACING.md, marginTop: 4 },
  youReceive: { color: COLORS.priceGreen, fontSize: FONT.size.xs },
  buyerPays: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  date: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  cancelBtn: { padding: SPACING.sm, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.danger },
  cancelBtnDisabled: { opacity: 0.5 },
  cancelText: { color: COLORS.danger, fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
});
