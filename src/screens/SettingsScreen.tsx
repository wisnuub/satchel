import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, Alert, Switch,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import { clearSession } from '../api/steam';
import { cacheClearAll } from '../utils/cache';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { Currency, Language } from '../types/steam';
import { CURRENCIES as CURRENCY_LIST } from '../types/steam';

export default function SettingsScreen() {
  const { settings, setSetting, setIsLoggedIn } = useApp();
  const [steamName, setSteamName] = useState('');
  const navigation = useNavigation();

  async function handleLogout() {
    Alert.alert('Log out', 'This will remove your Steam session from the device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out', style: 'destructive', onPress: async () => {
          await clearSession();
          await setSetting('steamId', '');
          await setSetting('onboardingComplete', false);
          setIsLoggedIn(false);
        },
      },
    ]);
  }

  async function handleClearCache() {
    await cacheClearAll();
    Alert.alert('Cache cleared', 'All cached prices and inventory data have been removed.');
  }

  function handleRelogin() {
    setSetting('onboardingComplete', false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Settings</Text>

        <Section title="Account">
          <Row label="Steam ID" value={settings.steamId || 'Not set'} />
          <RowButton label="Re-login to Steam" onPress={handleRelogin} />
          <RowButton label="Log out" onPress={handleLogout} danger />
        </Section>

        <Section title="Currency">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
            {CURRENCY_LIST.map(c => (
              <TouchableOpacity
                key={c.code}
                style={[styles.chip, settings.currency === c.code && styles.chipSelected]}
                onPress={() => setSetting('currency', c.code)}
              >
                <Text style={[styles.chipText, settings.currency === c.code && styles.chipTextSelected]}>
                  {c.code}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Section>

        <Section title="Language">
          {([['en', 'English'], ['id', 'Bahasa Indonesia']] as [Language, string][]).map(([code, label]) => (
            <TouchableOpacity
              key={code}
              style={[styles.langRow, settings.language === code && styles.langRowSelected]}
              onPress={() => setSetting('language', code)}
            >
              <Text style={styles.langLabel}>{label}</Text>
              {settings.language === code && <Text style={styles.check}>✓</Text>}
            </TouchableOpacity>
          ))}
        </Section>

        <Section title="Quick Sell">
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Text style={styles.rowLabel}>Show Quick Sell warning</Text>
              <Text style={styles.rowSub}>A caution dialog before instantly listing at lowest price</Text>
            </View>
            <Switch
              value={!settings.quickSellWarningDismissed}
              onValueChange={v => setSetting('quickSellWarningDismissed', !v)}
              trackColor={{ false: COLORS.border, true: COLORS.accent }}
              thumbColor={COLORS.text}
            />
          </View>
        </Section>

        <Section title="Data">
          <RowButton label="Clear cached prices and inventory" onPress={handleClearCache} />
          <RowButton label="Re-run setup" onPress={() => setSetting('onboardingComplete', false)} />
        </Section>

        <Text style={styles.version}>Satchel v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyles.container}>
      <Text style={sectionStyles.title}>{title}</Text>
      <View style={sectionStyles.card}>{children}</View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={rowStyles.value}>{value}</Text>
    </View>
  );
}

function RowButton({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={rowStyles.row} onPress={onPress}>
      <Text style={[rowStyles.label, danger && { color: COLORS.danger }]}>{label}</Text>
      <Text style={rowStyles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg, paddingTop: SPACING.xl, gap: SPACING.lg },
  heading: { color: COLORS.text, fontSize: FONT.size.xxl, fontWeight: FONT.weight.bold },
  chipRow: { paddingVertical: SPACING.sm },
  chip: {
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  chipSelected: { borderColor: COLORS.accent, backgroundColor: COLORS.accentDim },
  chipText: { color: COLORS.textMuted, fontSize: FONT.size.sm },
  chipTextSelected: { color: COLORS.text },
  langRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  langRowSelected: {},
  langLabel: { color: COLORS.text, fontSize: FONT.size.md },
  check: { color: COLORS.accent, fontSize: FONT.size.lg },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.md },
  switchLabel: { flex: 1 },
  rowLabel: { color: COLORS.text, fontSize: FONT.size.md },
  rowSub: { color: COLORS.textMuted, fontSize: FONT.size.sm, marginTop: 2 },
  version: { color: COLORS.textMuted, fontSize: FONT.size.xs, textAlign: 'center', marginTop: SPACING.lg },
});

const sectionStyles = StyleSheet.create({
  container: { gap: SPACING.xs },
  title: { color: COLORS.textMuted, fontSize: FONT.size.xs, textTransform: 'uppercase', letterSpacing: 1 },
  card: { backgroundColor: COLORS.cardBg, borderRadius: RADIUS.md, padding: SPACING.md, gap: SPACING.sm },
});

const rowStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: SPACING.xs },
  label: { color: COLORS.text, fontSize: FONT.size.md, flex: 1 },
  value: { color: COLORS.textMuted, fontSize: FONT.size.sm },
  chevron: { color: COLORS.textMuted, fontSize: FONT.size.xl },
});
