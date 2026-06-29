import React, {
  createContext, useContext, useRef, useState, useCallback,
} from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

// The hidden WebView loads steamcommunity.com after login.
// Android's WebView cookie store is shared between all WebView instances,
// so it already has steamLoginSecure + sessionid set by the login WebView.
// We never need to extract those cookies -- just make requests from within the WebView.

const BRIDGE_URL = 'https://steamcommunity.com/';

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

interface BridgeContextValue {
  request: (url: string, options?: RequestOptions) => Promise<unknown>;
  getSessionId: () => Promise<string>;
  isReady: boolean;
}

interface RequestOptions {
  method?: string;
  body?: Record<string, string | number>;
  headers?: Record<string, string>;
}

const SteamBridgeContext = createContext<BridgeContextValue | null>(null);

export function SteamBridgeProvider({ children }: { children: React.ReactNode }) {
  const webViewRef = useRef<WebView>(null);
  const pendingRef = useRef<Map<string, PendingRequest>>(new Map());
  const [isReady, setIsReady] = useState(false);

  const request = useCallback((url: string, options: RequestOptions = {}): Promise<unknown> => {
    return new Promise((resolve, reject) => {
      const reqId = Math.random().toString(36).slice(2);
      pendingRef.current.set(reqId, { resolve, reject });

      const bodyEntries = options.body
        ? Object.entries(options.body)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
            .join('&')
        : '';

      const script = `
(function() {
  fetch(${JSON.stringify(url)}, {
    method: ${JSON.stringify(options.method ?? 'GET')},
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Referer': 'https://steamcommunity.com/',
      ${JSON.stringify(options.headers ?? {})}
    },
    ${bodyEntries ? `body: ${JSON.stringify(bodyEntries)},` : ''}
    credentials: 'include',
  })
  .then(r => r.json())
  .then(data => window.ReactNativeWebView.postMessage(JSON.stringify({ reqId: ${JSON.stringify(reqId)}, ok: true, data })))
  .catch(err => window.ReactNativeWebView.postMessage(JSON.stringify({ reqId: ${JSON.stringify(reqId)}, ok: false, error: err.message })));
})();
true;
`;
      webViewRef.current?.injectJavaScript(script);

      // Timeout after 15 seconds
      setTimeout(() => {
        if (pendingRef.current.has(reqId)) {
          pendingRef.current.delete(reqId);
          reject(new Error('Request timed out'));
        }
      }, 15000);
    });
  }, []);

  const getSessionId = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reqId = Math.random().toString(36).slice(2);
      pendingRef.current.set(reqId, { resolve: resolve as (v: unknown) => void, reject });

      const script = `
(function() {
  function getCookie(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : '';
  }
  window.ReactNativeWebView.postMessage(JSON.stringify({
    reqId: ${JSON.stringify(reqId)},
    ok: true,
    data: getCookie('sessionid'),
  }));
})();
true;
`;
      webViewRef.current?.injectJavaScript(script);
      setTimeout(() => {
        if (pendingRef.current.has(reqId)) {
          pendingRef.current.delete(reqId);
          reject(new Error('Timed out reading sessionid'));
        }
      }, 5000);
    });
  }, []);

  function handleMessage(event: { nativeEvent: { data: string } }) {
    try {
      const { reqId, ok, data, error } = JSON.parse(event.nativeEvent.data);
      const pending = pendingRef.current.get(reqId);
      if (!pending) return;
      pendingRef.current.delete(reqId);
      if (ok) pending.resolve(data);
      else pending.reject(new Error(error ?? 'Bridge request failed'));
    } catch {}
  }

  return (
    <SteamBridgeContext.Provider value={{ request, getSessionId, isReady }}>
      {children}
      {/* Hidden WebView -- loads steamcommunity.com so it inherits the session cookies */}
      <View style={styles.hidden} pointerEvents="none">
        <WebView
          ref={webViewRef}
          source={{ uri: BRIDGE_URL }}
          onLoadEnd={() => setIsReady(true)}
          onMessage={handleMessage}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          javaScriptEnabled
          style={styles.webview}
        />
      </View>
    </SteamBridgeContext.Provider>
  );
}

export function useSteamBridge() {
  const ctx = useContext(SteamBridgeContext);
  if (!ctx) throw new Error('useSteamBridge must be used within SteamBridgeProvider');
  return ctx;
}

const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    left: -9999,
  },
  webview: { flex: 1 },
});
