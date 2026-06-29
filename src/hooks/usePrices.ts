import { useState, useCallback, useRef } from 'react';
import { fetchSteamPrice } from '../api/steam';
import type { SteamInventoryItem, SteamPriceData } from '../types/steam';

export type PriceMap = Record<string, SteamPriceData>;

export function usePrices(appId: number) {
  const [prices, setPrices] = useState<PriceMap>({});
  const [loadedCount, setLoadedCount] = useState(0);
  const abortRef = useRef(false);

  const loadPrices = useCallback(async (items: SteamInventoryItem[]) => {
    abortRef.current = false;
    const seen = new Set<string>();
    const unique = items.filter(item => {
      if (seen.has(item.market_hash_name)) return false;
      seen.add(item.market_hash_name);
      return true;
    });

    setLoadedCount(0);

    for (const item of unique) {
      if (abortRef.current) break;
      try {
        const price = await fetchSteamPrice(appId, item.market_hash_name);
        setPrices(prev => ({ ...prev, [item.market_hash_name]: price }));
        setLoadedCount(n => n + 1);
      } catch {
        // skip items that fail
      }
    }
  }, [appId]);

  const abort = useCallback(() => { abortRef.current = true; }, []);

  return { prices, loadedCount, loadPrices, abort };
}
