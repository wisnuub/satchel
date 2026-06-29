import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Language } from '../types/steam';
import { useApp } from '../context/AppContext';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { OnboardingStackParams } from '../navigation/types';

type Props = {
  navigation: NativeStackNavigationProp<OnboardingStackParams, 'OnboardingLanguage'>;
};

const LANGUAGES: { code: Language; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia' },
];

export default function OnboardingLanguageScreen({ navigation }: Props) {
  const { setSetting } = useApp();
  const [selected, setSelected] = useState<Language>('en');

  async function handleDone() {
    await setSetting('language', selected);
    await setSetting('onboardingComplete', true);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.step}>Step 3 of 3</Text>
        <Text style={styles.title}>Choose Language</Text>
        <Text style={styles.subtitle}>This only affects the app interface. Steam data is always fetched in English.</Text>
      </View>
      <View style={styles.list}>
        {LANGUAGES.map(l => (
          <TouchableOpacity
            key={l.code}
            style={[styles.row, selected === l.code && styles.rowSelected]}
            onPress={() => setSelected(l.code)}
          >
            <View>
              <Text style={styles.langLabel}>{l.label}</Text>
              <Text style={styles.langNative}>{l.native}</Text>
            </View>
            {selected === l.code && <Text style={styles.check}>✓</Text>}
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.btn} onPress={handleDone}>
          <Text style={styles.btnText}>Let's go</Text>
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
  langLabel: { color: COLORS.text, fontSize: FONT.size.md, fontWeight: FONT.weight.medium },
  langNative: { color: COLORS.textMuted, fontSize: FONT.size.sm },
  check: { color: COLORS.accent, fontSize: FONT.size.lg, fontWeight: FONT.weight.bold },
  footer: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  btn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: FONT.size.md, fontWeight: FONT.weight.bold },
});
