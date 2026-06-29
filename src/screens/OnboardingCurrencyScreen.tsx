import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { CURRENCIES } from '../types/steam';
import type { Currency } from '../types/steam';
import { detectCurrency, useApp } from '../context/AppContext';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { OnboardingStackParams } from '../navigation/types';

type Props = {
  navigation: NativeStackNavigationProp<OnboardingStackParams, 'OnboardingCurrency'>;
  route: RouteProp<OnboardingStackParams, 'OnboardingCurrency'>;
};

export default function OnboardingCurrencyScreen({ navigation, route }: Props) {
  const { countryCode } = route.params;
  const { setSetting } = useApp();
  const suggested = detectCurrency(countryCode);
  const [selected, setSelected] = useState<Currency>(suggested);

  async function handleNext() {
    await setSetting('currency', selected);
    await setSetting('steamId', route.params.steamId);
    navigation.navigate('OnboardingLanguage');
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.step}>Step 2 of 3</Text>
        <Text style={styles.title}>Choose Currency</Text>
        <Text style={styles.subtitle}>All prices are fetched in USD and converted for display. You can change this later in Settings.</Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {CURRENCIES.map(c => (
          <TouchableOpacity
            key={c.code}
            style={[styles.row, selected === c.code && styles.rowSelected]}
            onPress={() => setSelected(c.code)}
          >
            <View style={styles.rowLeft}>
              <Text style={styles.symbol}>{c.symbol}</Text>
              <View>
                <Text style={styles.code}>{c.code}</Text>
                <Text style={styles.label}>{c.label}</Text>
              </View>
            </View>
            {selected === c.code && <Text style={styles.check}>✓</Text>}
            {c.code === suggested && selected !== c.code && (
              <Text style={styles.suggested}>Suggested</Text>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.btn} onPress={handleNext}>
          <Text style={styles.btnText}>Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.lg, paddingTop: SPACING.xxl + SPACING.xl, backgroundColor: COLORS.surface },
  step: { color: COLORS.accent, fontSize: FONT.size.sm, fontWeight: FONT.weight.medium },
  title: { color: COLORS.text, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold, marginTop: SPACING.xs },
  subtitle: { color: COLORS.textSecondary, fontSize: FONT.size.sm, marginTop: SPACING.xs },
  list: { padding: SPACING.lg, gap: SPACING.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md,
    padding: SPACING.md, borderWidth: 1, borderColor: 'transparent',
  },
  rowSelected: { borderColor: COLORS.accent },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  symbol: { color: COLORS.text, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold, width: 32, textAlign: 'center' },
  code: { color: COLORS.text, fontSize: FONT.size.md, fontWeight: FONT.weight.medium },
  label: { color: COLORS.textMuted, fontSize: FONT.size.sm },
  check: { color: COLORS.accent, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold },
  suggested: { color: COLORS.textMuted, fontSize: FONT.size.xs, backgroundColor: COLORS.surface, paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.sm },
  footer: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  btn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: FONT.size.md, fontWeight: FONT.weight.bold },
});
