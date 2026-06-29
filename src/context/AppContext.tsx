import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppSettings, Currency, Language } from '../types/steam';
import { COUNTRY_TO_CURRENCY } from '../types/steam';
import { getSession } from '../api/steam';

const SETTINGS_KEY = 'satchel:settings';

const defaults: AppSettings = {
  steamId: '',
  currency: 'USD',
  language: 'en',
  onboardingComplete: false,
  quickSellWarningDismissed: false,
};

interface AppContextValue {
  settings: AppSettings;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<void>;
  isLoggedIn: boolean;
  setIsLoggedIn: (v: boolean) => void;
  exchangeRates: Record<string, number>;
  setExchangeRates: (r: Record<string, number>) => void;
  formatPrice: (usd: number) => string;
  loading: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaults);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({ USD: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      try {
        const raw = await AsyncStorage.getItem(SETTINGS_KEY);
        if (raw) setSettings({ ...defaults, ...JSON.parse(raw) });
        const session = await getSession();
        setIsLoggedIn(!!session);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  async function setSetting<K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  }

  function formatPrice(usd: number): string {
    const rate = exchangeRates[settings.currency] ?? 1;
    const converted = usd * rate;
    const { currency } = settings;

    if (currency === 'IDR') {
      return `Rp ${Math.round(converted).toLocaleString('id-ID')}`;
    }
    const symbols: Record<string, string> = {
      USD: '$', EUR: '€', GBP: '£', SGD: 'S$', MYR: 'RM', AUD: 'A$',
    };
    const symbol = symbols[currency] ?? currency;
    return `${symbol}${converted.toFixed(2)}`;
  }

  return (
    <AppContext.Provider
      value={{ settings, setSetting, isLoggedIn, setIsLoggedIn, exchangeRates, setExchangeRates, formatPrice, loading }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function detectCurrency(countryCode?: string): Currency {
  if (!countryCode) return 'USD';
  return COUNTRY_TO_CURRENCY[countryCode.toUpperCase()] ?? 'USD';
}
