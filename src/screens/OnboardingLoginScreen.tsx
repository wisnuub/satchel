import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { saveSession, fetchPlayerSummary } from '../api/steam';
import { COLORS, FONT, SPACING } from '../utils/theme';
import type { OnboardingStackParams } from '../navigation/types';

type Props = {
  navigation: NativeStackNavigationProp<OnboardingStackParams, 'OnboardingLogin'>;
};

const STEAM_LOGIN_URL = 'https://steamcommunity.com/login/home/';
const SUCCESS_URL = 'https://steamcommunity.com/';

const COOKIE_INJECTOR = `
(function() {
  function getCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? match[2] : null;
  }
  const loginSecure = getCookie('steamLoginSecure');
  const sessionId = getCookie('sessionid');
  if (loginSecure && sessionId) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ loginSecure, sessionId }));
  }
})();
true;
`;

export default function OnboardingLoginScreen({ navigation }: Props) {
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  async function handleNavigationChange(nav: WebViewNavigation) {
    if (!nav.url.startsWith(SUCCESS_URL)) return;
    if (processing) return;
    setProcessing(true);
  }

  async function handleMessage(event: { nativeEvent: { data: string } }) {
    try {
      const { loginSecure, sessionId } = JSON.parse(event.nativeEvent.data);
      if (!loginSecure || !sessionId) return;

      const steamIdMatch = loginSecure.match(/^(\d+)/);
      const steamId = steamIdMatch?.[1] ?? '';

      await saveSession({ loginSecure, sessionId, steamId });

      const profile = await fetchPlayerSummary(steamId);
      navigation.navigate('OnboardingCurrency', {
        steamId,
        countryCode: profile?.loccountrycode,
      });
    } catch {
      setProcessing(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sign in to Steam</Text>
        <Text style={styles.subtitle}>Satchel needs your Steam account to read your inventory and list items for sale.</Text>
      </View>
      {processing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.processingText}>Signing you in...</Text>
        </View>
      ) : (
        <WebView
          source={{ uri: STEAM_LOGIN_URL }}
          onNavigationStateChange={handleNavigationChange}
          onMessage={handleMessage}
          injectedJavaScriptBeforeContentLoaded=""
          injectedJavaScript={COOKIE_INJECTOR}
          onLoadEnd={() => setLoading(false)}
          style={styles.webview}
        />
      )}
      {loading && !processing && (
        <View style={StyleSheet.absoluteFill}>
          <ActivityIndicator size="large" color={COLORS.accent} style={styles.center} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.lg, paddingTop: SPACING.xxl + SPACING.xl, backgroundColor: COLORS.surface },
  title: { color: COLORS.text, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold },
  subtitle: { color: COLORS.textSecondary, fontSize: FONT.size.sm, marginTop: SPACING.xs },
  webview: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  processingText: { color: COLORS.textSecondary, marginTop: SPACING.md, fontSize: FONT.size.md },
});
