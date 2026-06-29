import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, LogBox } from 'react-native';
import { WebView } from 'react-native-webview';
import type { WebViewNavigation } from 'react-native-webview';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { saveSession, fetchPlayerSummary } from '../api/steam';
import { COLORS, FONT, SPACING } from '../utils/theme';
import type { OnboardingStackParams } from '../navigation/types';

// Suppress InteractionManager deprecation noise from React Navigation internals
LogBox.ignoreLogs(['InteractionManager']);

type Props = {
  navigation: NativeStackNavigationProp<OnboardingStackParams, 'OnboardingLogin'>;
};

const STEAM_LOGIN_URL = 'https://steamcommunity.com/login/home/';
const SUCCESS_HOST = 'steamcommunity.com';

const COOKIE_SCRIPT = `
(function() {
  function getCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }
  const loginSecure = getCookie('steamLoginSecure');
  const sessionId = getCookie('sessionid');
  window.ReactNativeWebView.postMessage(JSON.stringify({
    type: 'cookies',
    loginSecure: loginSecure || '',
    sessionId: sessionId || '',
    allCookies: document.cookie,
  }));
})();
true;
`;

export default function OnboardingLoginScreen({ navigation }: Props) {
  const webViewRef = useRef<WebView>(null);
  const [webLoading, setWebLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const handledRef = useRef(false);

  function handleNavigationChange(nav: WebViewNavigation) {
    // Once we land on steamcommunity.com after login, inject the cookie reader
    try {
      const url = new URL(nav.url);
      if (url.hostname === SUCCESS_HOST && nav.url !== STEAM_LOGIN_URL && !handledRef.current) {
        webViewRef.current?.injectJavaScript(COOKIE_SCRIPT);
      }
    } catch {}
  }

  async function handleMessage(event: { nativeEvent: { data: string } }) {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type !== 'cookies') return;
      if (handledRef.current) return;

      const { loginSecure, sessionId } = data;

      if (!sessionId) {
        // Not logged in yet, cookies not ready
        return;
      }

      if (!loginSecure) {
        // steamLoginSecure is HttpOnly on this device -- show helpful message
        setError(
          'Steam login succeeded but session cookies are restricted on this device. ' +
          'Please try logging in via the Steam app first, then return here.'
        );
        return;
      }

      handledRef.current = true;
      setProcessing(true);

      const steamIdMatch = loginSecure.match(/^(\d+)/);
      const steamId = steamIdMatch?.[1] ?? '';

      await saveSession({ loginSecure, sessionId, steamId });

      const profile = await fetchPlayerSummary(steamId);
      navigation.navigate('OnboardingCurrency', {
        steamId,
        countryCode: profile?.loccountrycode,
      });
    } catch (e) {
      setProcessing(false);
      handledRef.current = false;
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Sign in to Steam</Text>
        <Text style={styles.subtitle}>
          Log in with your Steam account to read your inventory and list items for sale.
        </Text>
      </View>

      {/* WebView stays mounted at all times so cookies can be read */}
      <View style={styles.webviewContainer}>
        <WebView
          ref={webViewRef}
          source={{ uri: STEAM_LOGIN_URL }}
          onNavigationStateChange={handleNavigationChange}
          onMessage={handleMessage}
          onLoadEnd={() => setWebLoading(false)}
          onError={() => setError('Failed to load Steam login page. Check your connection.')}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          style={styles.webview}
        />

        {/* Loading overlay -- sits on top, WebView remains mounted underneath */}
        {(webLoading || processing) && (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color={COLORS.accent} />
            <Text style={styles.overlayText}>
              {processing ? 'Signing you in...' : 'Loading Steam...'}
            </Text>
          </View>
        )}
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    padding: SPACING.lg,
    paddingTop: SPACING.xxl + SPACING.xl,
    backgroundColor: COLORS.surface,
  },
  title: { color: COLORS.text, fontSize: FONT.size.xl, fontWeight: FONT.weight.bold },
  subtitle: { color: COLORS.textSecondary, fontSize: FONT.size.sm, marginTop: SPACING.xs },
  webviewContainer: { flex: 1, position: 'relative' },
  webview: { flex: 1 },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  overlayText: { color: COLORS.textSecondary, fontSize: FONT.size.md },
  errorBanner: { backgroundColor: COLORS.danger, padding: SPACING.md },
  errorText: { color: '#fff', fontSize: FONT.size.sm },
});
