import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  SafeAreaView, Image, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { fetchSteamPrice, fetchPriceHistory, sellItem } from '../api/steam';
import { useSteamBridge } from '../context/SteamBridgeContext';
import { useApp } from '../context/AppContext';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { RootStackParams } from '../navigation/types';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParams, 'SellModal'>;
  route: RouteProp<RootStackParams, 'SellModal'>;
};

type State = 'idle' | 'loading' | 'success' | 'error';

export default function SellModal({ navigation, route }: Props) {
  const { item } = route.params;
  const { formatPrice, settings } = useApp();
  const bridge = useSteamBridge();

  const [lowestUsd, setLowestUsd] = useState<number | null>(null);
  const [lastSaleUsd, setLastSaleUsd] = useState<number | null>(null);
  const [priceInput, setPriceInput] = useState('');
  const [state, setState] = useState<State>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function load() {
      setState('loading');
      try {
        const [price, last] = await Promise.all([
          fetchSteamPrice(item.appid, item.market_hash_name),
          fetchPriceHistory(item.appid, item.market_hash_name, bridge),
        ]);
        setLowestUsd(price.lowest_price_usd);
        setLastSaleUsd(last || null);
      } finally {
        setState('idle');
      }
    }
    load();
  }, []);

  const inputUsd = parseFloat(priceInput) || 0;
  const youReceiveUsd = inputUsd * 0.85;

  async function handleConfirm() {
    if (inputUsd <= 0) { Alert.alert('Enter a price first'); return; }
    setState('loading');
    setErrorMsg('');
    try {
      await sellItem(item.appid, item.assetid, item.contextid ? parseInt(item.contextid) : 2, inputUsd, bridge);
      setState('success');
    } catch (e: unknown) {
      setState('error');
      setErrorMsg(e instanceof Error ? e.message : 'Failed to list item');
    }
  }

  const nameColor = item.name_color ? `#${item.name_color}` : COLORS.text;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.handle} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.itemRow}>
          <Image source={{ uri: item.icon_url }} style={styles.icon} resizeMode="contain" />
          <View style={styles.itemInfo}>
            <Text style={[styles.itemName, { color: nameColor }]}>{item.name}</Text>
            <Text style={styles.itemType}>{item.type}</Text>
          </View>
        </View>

        <View style={styles.refRow}>
          <RefPrice label="Lowest on Steam" value={lowestUsd} formatPrice={formatPrice} />
          <RefPrice label="Last sold" value={lastSaleUsd} formatPrice={formatPrice} />
        </View>

        {state === 'success' ? (
          <View style={styles.successBox}>
            <Text style={styles.successIcon}>✓</Text>
            <Text style={styles.successText}>Listed successfully!</Text>
            <Text style={styles.successSub}>Check Steam Market for your listing. Confirm with Steam Guard if prompted.</Text>
            <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Your asking price (USD)</Text>
              <View style={styles.inputRow}>
                <Text style={styles.currencySign}>$</Text>
                <TextInput
                  style={styles.input}
                  value={priceInput}
                  onChangeText={setPriceInput}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <Text style={styles.receiveText}>
                You receive: {youReceiveUsd > 0 ? formatPrice(youReceiveUsd) : '--'}
                {'  '}
                <Text style={styles.feeNote}>(after 15% Steam fee)</Text>
              </Text>
            </View>

            {state === 'error' && <Text style={styles.errorText}>{errorMsg}</Text>}

            <TouchableOpacity
              style={[styles.confirmBtn, state === 'loading' && styles.confirmBtnDisabled]}
              onPress={handleConfirm}
              disabled={state === 'loading'}
            >
              {state === 'loading' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.confirmBtnText}>List for Sale</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function RefPrice({ label, value, formatPrice }: { label: string; value: number | null; formatPrice: (n: number) => string }) {
  return (
    <View style={refStyles.box}>
      <Text style={refStyles.label}>{label}</Text>
      <Text style={refStyles.value}>{value !== null ? formatPrice(value) : '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.surface },
  handle: { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginTop: SPACING.sm },
  content: { padding: SPACING.lg, gap: SPACING.lg },
  itemRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  icon: { width: 80, height: 60 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: FONT.size.md, fontWeight: FONT.weight.bold },
  itemType: { color: COLORS.textMuted, fontSize: FONT.size.sm, marginTop: 2 },
  refRow: { flexDirection: 'row', gap: SPACING.md },
  inputSection: { gap: SPACING.sm },
  inputLabel: { color: COLORS.textSecondary, fontSize: FONT.size.sm },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md },
  currencySign: { color: COLORS.textMuted, fontSize: FONT.size.lg, marginRight: SPACING.xs },
  input: { flex: 1, color: COLORS.text, fontSize: FONT.size.xl, paddingVertical: SPACING.md, fontWeight: FONT.weight.medium },
  receiveText: { color: COLORS.priceGreen, fontSize: FONT.size.sm },
  feeNote: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  errorText: { color: COLORS.danger, fontSize: FONT.size.sm, textAlign: 'center' },
  confirmBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: { color: '#fff', fontSize: FONT.size.md, fontWeight: FONT.weight.bold },
  cancelBtn: { alignItems: 'center', padding: SPACING.sm },
  cancelBtnText: { color: COLORS.textMuted, fontSize: FONT.size.md },
  successBox: { alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xl },
  successIcon: { fontSize: 48, color: COLORS.accent },
  successText: { color: COLORS.text, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold },
  successSub: { color: COLORS.textSecondary, fontSize: FONT.size.sm, textAlign: 'center' },
  doneBtn: { backgroundColor: COLORS.accent, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderRadius: RADIUS.md },
  doneBtnText: { color: '#fff', fontWeight: FONT.weight.bold },
});

const refStyles = StyleSheet.create({
  box: { flex: 1, backgroundColor: COLORS.background, borderRadius: RADIUS.md, padding: SPACING.sm, gap: 4 },
  label: { color: COLORS.textMuted, fontSize: FONT.size.xs },
  value: { color: COLORS.text, fontSize: FONT.size.md, fontWeight: FONT.weight.medium },
});
