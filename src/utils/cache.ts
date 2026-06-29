import AsyncStorage from '@react-native-async-storage/async-storage';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(`satchel:cache:${key}`);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() > entry.expiresAt) {
      await AsyncStorage.removeItem(`satchel:cache:${key}`);
      return null;
    }
    return entry.value;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(key: string, value: T, ttlMs: number): Promise<void> {
  try {
    const entry: CacheEntry<T> = { value, expiresAt: Date.now() + ttlMs };
    await AsyncStorage.setItem(`satchel:cache:${key}`, JSON.stringify(entry));
  } catch {
    // silently ignore storage errors
  }
}

export async function cacheClear(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(`satchel:cache:${key}`);
  } catch {}
}

export async function cacheClearAll(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(k => k.startsWith('satchel:cache:'));
    await AsyncStorage.multiRemove(cacheKeys);
  } catch {}
}

export const TTL = {
  INVENTORY: 5 * 60 * 1000,
  STEAM_PRICE: 10 * 60 * 1000,
  SKINPORT_PRICE: 15 * 60 * 1000,
  EXCHANGE_RATE: 60 * 60 * 1000,
  LISTINGS: 2 * 60 * 1000,
};
