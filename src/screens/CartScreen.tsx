import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, SafeAreaView,
  TouchableOpacity, TextInput, Image, ActivityIndicator, Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { sellItem } from '../api/steam';
import { useSteamBridge } from '../context/SteamBridgeContext';
import { useApp } from '../context/AppContext';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { RootStackParams } from '../navigation/types';
import type { CartItem } from '../types/steam';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParams, 'CartScreen'>;
  route: RouteProp<RootStackParams, 'CartScreen'>;
};

interface CartRow extends CartItem {
  inputPrice: string;
  result?: 'ok' | 'err';
  errMsg?: string;
}

export default function CartScreen({ navigation, route }: Props) {
  const { quickSell } = route.params;
  const { formatPrice, settings } = useApp();
  const bridge = useSteamBridge();

  const [rows, setRows] = useState<CartRow[]>(
    route.params.items.map(ci => ({
      ...ci,
      inputPrice: ci.priceUsd > 0 ? ci.priceUsd.toFixed(2) : '',
    })),
  );
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  function updatePrice(assetid: string, value: string) {
    setRows(prev => prev.map(r => r.item.assetid === assetid ? { ...r, inputPrice: value } : r));
  }

  function removeItem(assetid: string) {
    setRows(prev => prev.filter(r => r.item.assetid !== assetid));
  }

  const totalReceiveUsd = useMemo(() =>
    rows.reduce((sum, r) => sum + (parseFloat(r.inputPrice) || 0) * 0.85, 0),
    [rows],
  );

  async function handleListAll() {
    if (rows.some(r => !(parseFloat(r.inputPrice) > 0))) {
      Alert.alert('Missing prices', 'Please enter a price for all items before listing.');
      return;
    }

    setSubmitting(true);
    setProgress(0);
    let count = 0;

    const updated = [...rows];
    for (let i = 0; i < updated.length; i++) {
      const row = updated[i];
      const price = parseFloat(row.inputPrice);
      try {
        await sellItem(
          row.item.appid,
          row.item.assetid,
          row.item.contextid ? parseInt(row.item.contextid) : 2,
          price,
          bridge,
        );
        updated[i] = { ...row, result: 'ok' };
      } catch (e: unknown) {
        updated[i] = { ...row, result: 'err', errMsg: e instanceof Error ? e.message : 'Failed' };
      }
      count++;
      setProgress(count);
      setRows([...updated]);
    }

    setSubmitting(false);
    setDone(true);
  }

  const successCount = rows.filter(r => r.result === 'ok').length;
  const failCount = rows.filter(r => r.result === 'err').length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} disabled={submitting}>
          <Text style={styles.back}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{quickSell ? '⚡ Quick Sell' : 'Sell Cart'}</Text>
      </View>

      {quickSell && !done && (
        <View style={styles.cautionBanner}>
          <Text style={styles.cautionText}>
            Items will be listed at current lowest prices. Prices may change. Satchel is not responsible for losses.
          </Text>
        </View>
      )}

      {done && (
        <View style={styles.summaryBanner}>
          <Text style={styles.summaryText}>
            {successCount} listed successfully{failCount > 0 ? `, ${failCount} failed` : ''}
          </Text>
          <Text style={styles.summaryNote}>Confirm any Steam Guard prompts in your Steam app.</Text>
        </View>
      )}

      <FlatList
        data={rows}
        keyExtractor={r => r.item.assetid}
        contentContainerStyle={styles.list}
        renderItem={({ item: row }) => (
          <CartRowItem
            row={row}
            quickSell={!!quickSell}
            done={done}
            formatPrice={formatPrice}
            onChangePrice={v => updatePrice(row.item.assetid, v)}
            onRemove={() => removeItem(row.item.assetid)}
          />
        )}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>You receive</Text>
          <Text style={styles.totalValue}>{formatPrice(totalReceiveUsd)}</Text>
        </View>
        {!done && (
          <TouchableOpacity
            style={[styles.listBtn, submitting && styles.listBtnDisabled]}
            onPress={handleListAll}
            disabled={submitting || rows.length === 0}
          >
            {submitting ? (
              <Text style={styles.listBtnText}>Listing {progress}/{rows.length}...</Text>
            ) : (
              <Text style={styles.listBtnText}>{quickSell ? 'Confirm and List All' : 'List All'}</Text>
            )}
          </TouchableOpacity>
        )}
        {done && (
          <TouchableOpacity style={styles.listBtn} onPress={() => navigation.popToTop()}>
            <Text style={styles.listBtnText}>Done</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

function CartRowItem({
  row, quickSell, done, formatPrice, onChangePrice, onRemove,
}: {
  row: CartRow;
  quickSell: boolean;
  done: boolean;
  formatPrice: (n: number) => string;
  onChangePrice: (v: string) => void;
  onRemove: () => void;
}) {
  const nameColor = row.item.name_color ? `#${row.item.name_color}` : COLORS.text;
  const inputUsd = parseFloat(row.inputPrice) || 0;
  const receiveUsd = inputUsd * 0.85;

  return (
    <View style={[rowStyles.card, row.result === 'ok' && rowStyles.cardOk, row.result === 'err' && rowStyles.cardErr]}>
      <Image source={{ uri: row.item.icon_url }} style={rowStyles.icon} resizeMode="contain" />
      <View style={rowStyles.info}>
        <Text style={[rowStyles.name, { color: nameColor }]} numberOfLines={1}>{row.item.name}</Text>
        {quickSell ? (
          <Text style={rowStyles.price}>{formatPrice(inputUsd)}</Text>
        ) : (
          <View style={rowStyles.inputRow}>
            <Text style={rowStyles.sign}>$</Text>
            <TextInput
              style={rowStyles.input}
              value={row.inputPrice}
              onChangeText={onChangePrice}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={COLORS.textMuted}
              editable={!done}
            />
          </View>
        )}
        <Text style={rowStyles.receive}>
          Receive: {receiveUsd > 0 ? formatPrice(receiveUsd) : '--'}
        </Text>
        {row.result === 'err' && <Text style={rowStyles.errMsg}>{row.errMsg}</Text>}
      </View>
      {row.result === 'ok' && <Text style={rowStyles.resultOk}>✓</Text>}
      {row.result === 'err' && <Text style={rowStyles.resultErr}>✗</Text>}
      {!done && !row.result && (
        <TouchableOpacity onPress={onRemove} style={rowStyles.removeBtn}>
          <Text style={rowStyles.removeText}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, backgroundColor: COLORS.surface },
  back: { color: COLORS.accent, fontSize: FONT.size.lg },
  title: { color: COLORS.text, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold },
  cautionBanner: { backgroundColor: '#7a3a00', padding: SPACING.md },
  cautionText: { color: '#ffcc80', fontSize: FONT.size.sm },
  summaryBanner: { backgroundColor: COLORS.accentDim, padding: SPACING.md, gap: 4 },
  summaryText: { color: COLORS.text, fontSize: FONT.size.md, fontWeight: FONT.weight.medium },
  summaryNote: { color: COLORS.textSecondary, fontSize: FONT.size.sm },
  list: { padding: SPACING.md, gap: SPACING.sm },
  footer: { padding: SPACING.md, backgroundColor: COLORS.surface, gap: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: COLORS.textSecondary, fontSize: FONT.size.md },
  totalValue: { color: COLORS.priceGreen, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold },
  listBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  listBtnDisabled: { opacity: 0.6 },
  listBtnText: { color: '#fff', fontSize: FONT.size.md, fontWeight: FONT.weight.bold },
});

const rowStyles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md, padding: SPACING.sm, borderWidth: 1, borderColor: 'transparent' },
  cardOk: { borderColor: COLORS.accent },
  cardErr: { borderColor: COLORS.danger },
  icon: { width: 60, height: 45 },
  info: { flex: 1, gap: 4 },
  name: { fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  price: { color: COLORS.text, fontSize: FONT.size.md, fontWeight: FONT.weight.medium },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: RADIUS.sm, paddingHorizontal: SPACING.sm },
  sign: { color: COLORS.textMuted },
  input: { flex: 1, color: COLORS.text, fontSize: FONT.size.md, paddingVertical: SPACING.xs },
  receive: { color: COLORS.priceGreen, fontSize: FONT.size.xs },
  errMsg: { color: COLORS.danger, fontSize: FONT.size.xs },
  resultOk: { color: COLORS.accent, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold },
  resultErr: { color: COLORS.danger, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold },
  removeBtn: { padding: SPACING.xs },
  removeText: { color: COLORS.textMuted, fontSize: FONT.size.md },
});
