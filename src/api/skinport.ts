import { cacheGet, cacheSet, TTL } from '../utils/cache';

interface SkinportItem {
  market_hash_name: string;
  suggested_price: number | null;
  min_price: number | null;
  quantity: number;
}

interface SkinportResponse {
  [key: string]: SkinportItem;
}

const SUPPORTED_APP_IDS = new Set([730, 570, 3678970]);

let priceMapByApp: Record<number, Map<string, number>> = {};

export async function fetchSkinportPrices(appId: number): Promise<Map<string, number>> {
  if (!SUPPORTED_APP_IDS.has(appId)) return new Map();

  const cacheKey = `skinport:${appId}`;
  const cached = await cacheGet<[string, number][]>(cacheKey);
  if (cached) {
    priceMapByApp[appId] = new Map(cached);
    return priceMapByApp[appId];
  }

  try {
    const res = await fetch(
      `https://api.skinport.com/v1/items?app_id=${appId}&currency=USD`,
    );
    if (!res.ok) throw new Error(`Skinport fetch failed: ${res.status}`);
    const data: SkinportItem[] = await res.json();

    const map = new Map<string, number>();
    for (const item of data) {
      const price = item.min_price ?? item.suggested_price;
      if (price !== null && price > 0) {
        map.set(item.market_hash_name, price);
      }
    }

    await cacheSet(cacheKey, [...map.entries()], TTL.SKINPORT_PRICE);
    priceMapByApp[appId] = map;
    return map;
  } catch {
    return new Map();
  }
}

export function getSkinportPrice(
  appId: number,
  marketHashName: string,
): number | null {
  const map = priceMapByApp[appId];
  if (!map) return null;
  return map.get(marketHashName) ?? null;
}
