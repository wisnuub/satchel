import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Image } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GAMES } from '../types/steam';
import type { Game } from '../types/steam';
import { useApp } from '../context/AppContext';
import { COLORS, FONT, SPACING, RADIUS } from '../utils/theme';
import type { RootStackParams } from '../navigation/types';

const GAME_ICONS: Record<number, string> = {
  730: '🔫',
  570: '🛡️',
  3678970: '⚔️',
};

type Props = {
  navigation: NativeStackNavigationProp<RootStackParams, 'MainTabs'>;
};

export default function HomeScreen({ navigation }: Props) {
  const { settings, isLoggedIn } = useApp();

  function handleGamePress(game: Game) {
    navigation.navigate('Inventory', { game });
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.appName}>Satchel</Text>
        {isLoggedIn && settings.steamId ? (
          <Text style={styles.steamId}>Steam ID: {settings.steamId}</Text>
        ) : (
          <Text style={styles.loginHint}>Sign in to view your inventory</Text>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.sectionLabel}>Select a game</Text>
        {GAMES.map(game => (
          <TouchableOpacity
            key={game.id}
            style={styles.gameCard}
            onPress={() => handleGamePress(game)}
            activeOpacity={0.75}
          >
            <Text style={styles.gameIcon}>{GAME_ICONS[game.id]}</Text>
            <View style={styles.gameInfo}>
              <Text style={styles.gameName}>{game.label}</Text>
              <Text style={styles.gameHint}>Tap to view inventory</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  appName: {
    color: COLORS.text,
    fontSize: FONT.size.xxl,
    fontWeight: FONT.weight.bold,
    letterSpacing: 0.5,
  },
  steamId: { color: COLORS.textMuted, fontSize: FONT.size.sm, marginTop: SPACING.xs },
  loginHint: { color: COLORS.accent, fontSize: FONT.size.sm, marginTop: SPACING.xs },
  content: { flex: 1, padding: SPACING.lg, gap: SPACING.sm },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: FONT.size.xs,
    fontWeight: FONT.weight.medium,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.xs,
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.md,
  },
  gameIcon: { fontSize: 32 },
  gameInfo: { flex: 1 },
  gameName: { color: COLORS.text, fontSize: FONT.size.md, fontWeight: FONT.weight.medium },
  gameHint: { color: COLORS.textMuted, fontSize: FONT.size.sm, marginTop: 2 },
  chevron: { color: COLORS.textMuted, fontSize: FONT.size.xl },
});
