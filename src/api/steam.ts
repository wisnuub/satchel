import * as SecureStore from 'expo-secure-store';
import { cacheGet, cacheSet, TTL } from '../utils/cache';
import { enqueue } from '../utils/rateLimit';
import type {
  SteamInventoryItem,
  SteamInventoryResponse,
  SteamPriceData,
  SteamMyListingsResponse,
  SteamListing,
  SteamPlayerSummary,
} from '../types/steam';

const ICON_BASE = 'https://community.cloudflare.steamstatic.com/economy/image/';

export function buildIconUrl(iconUrl: string): string {
  return `${ICON_BASE}${iconUrl}`;
}

function buildInspectLink(
  template: string,
  steamId: string,
  assetId: string,
): string {
  return template
    .replace('%owner_steamid%', steamId)
    .replace('%assetid%', assetId);
}

export async function fetchInventory(
  steamId: string,
  appId: number,
  contextId = 2,
): Promise<SteamInventoryItem[]> {
  const cacheKey = `inventory:${steamId}:${appId}`;
  const cached = await cacheGet<SteamInventoryItem[]>(cacheKey);
  if (cached) return cached;

  const url = `https://steamcommunity.com/inventory/${steamId}/${appId}/${contextId}?l=english&count=5000`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Inventory fetch failed: ${res.status}`);
  const data: SteamInventoryResponse = await res.json();

  const descMap = new Map(
    data.descriptions.map(d => [`${d.classid}:${d.instanceid}`, d]),
  );

  const items: SteamInventoryItem[] = [];
  for (const asset of data.assets) {
    const desc = descMap.get(`${asset.classid}:${asset.instanceid}`);
    if (!desc) continue;
    if (desc.marketable !== 1 || desc.tradable !== 1) continue;

    const inspectAction = desc.actions?.find(a => a.name.includes('Inspect'));
    const inspect_link = inspectAction
      ? buildInspectLink(inspectAction.link, steamId, asset.assetid)
      : undefined;

    items.push({
      assetid: asset.assetid,
      classid: asset.classid,
      instanceid: asset.instanceid,
      amount: parseInt(asset.amount, 10),
      appid: asset.appid,
      contextid: asset.contextid,
      name: desc.name,
      market_name: desc.market_name,
      market_hash_name: desc.market_hash_name,
      icon_url: buildIconUrl(desc.icon_url),
      icon_url_large: desc.icon_url_large
        ? buildIconUrl(desc.icon_url_large)
        : undefined,
      type: desc.type,
      name_color: desc.name_color,
      background_color: desc.background_color,
      tags: desc.tags,
      inspect_link,
    });
  }

  await cacheSet(cacheKey, items, TTL.INVENTORY);
  return items;
}

function parseSteamUsdPrice(str: string | undefined): number {
  if (!str) return 0;
  // Strip everything except digits and period, then parse
  const cleaned = str.replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
}

export async function fetchSteamPrice(
  appId: number,
  marketHashName: string,
): Promise<SteamPriceData> {
  const cacheKey = `price:${appId}:${marketHashName}`;
  const cached = await cacheGet<SteamPriceData>(cacheKey);
  if (cached) return cached;

  return enqueue(async () => {
    const name = encodeURIComponent(marketHashName);
    const url = `https://steamcommunity.com/market/priceoverview/?appid=${appId}&currency=1&market_hash_name=${name}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Price fetch failed: ${res.status}`);
    const data = await res.json();

    const priceData: SteamPriceData = {
      lowest_price_usd: parseSteamUsdPrice(data.lowest_price),
      median_price_usd: parseSteamUsdPrice(data.median_price),
      volume: parseInt(data.volume?.replace(/,/g, '') ?? '0', 10) || 0,
    };

    await cacheSet(cacheKey, priceData, TTL.STEAM_PRICE);
    return priceData;
  });
}

export async function fetchPriceHistory(
  appId: number,
  marketHashName: string,
): Promise<number> {
  const cacheKey = `history:${appId}:${marketHashName}`;
  const cached = await cacheGet<number>(cacheKey);
  if (cached !== null) return cached;

  const session = await getSession();
  if (!session) return 0;

  return enqueue(async () => {
    const name = encodeURIComponent(marketHashName);
    const url = `https://steamcommunity.com/market/pricehistory/?appid=${appId}&market_hash_name=${name}`;
    const res = await fetch(url, {
      headers: { Cookie: `steamLoginSecure=${session.loginSecure}; sessionid=${session.sessionId}` },
    });
    if (!res.ok) return 0;
    const data = await res.json();
    if (!data.success || !data.prices?.length) return 0;

    // prices is array of [date_str, price_usd, volume_str]
    const lastEntry = data.prices[data.prices.length - 1];
    const lastSale = parseFloat(lastEntry[1]) || 0;
    await cacheSet(cacheKey, lastSale, TTL.STEAM_PRICE);
    return lastSale;
  });
}

export interface SteamSession {
  loginSecure: string;
  sessionId: string;
  steamId: string;
}

export async function saveSession(session: SteamSession): Promise<void> {
  await SecureStore.setItemAsync('satchel:session', JSON.stringify(session));
}

export async function getSession(): Promise<SteamSession | null> {
  try {
    const raw = await SecureStore.getItemAsync('satchel:session');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync('satchel:session');
}

export async function fetchPlayerSummary(
  steamId: string,
): Promise<SteamPlayerSummary | null> {
  try {
    const url = `https://steamcommunity.com/profiles/${steamId}?xml=1`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const text = await res.text();

    const name = text.match(/<steamID><!\[CDATA\[(.+?)\]\]><\/steamID>/)?.[1] ?? '';
    const avatar = text.match(/<avatarFull><!\[CDATA\[(.+?)\]\]><\/avatarFull>/)?.[1] ?? '';
    const country = text.match(/<location>(?:.*?,\s*)?([A-Z]{2})<\/location>/)?.[1];

    return { steamid: steamId, personaname: name, avatarfull: avatar, loccountrycode: country };
  } catch {
    return null;
  }
}

export async function sellItem(
  appId: number,
  assetId: string,
  contextId: number,
  priceUsd: number,
): Promise<void> {
  const session = await getSession();
  if (!session) throw new Error('Not logged in');

  // Steam takes 15% fee. Price we send is what seller receives (cents).
  const sellerReceivesCents = Math.round(priceUsd * 100 * 0.85);

  const body = new URLSearchParams({
    sessionid: session.sessionId,
    appid: String(appId),
    contextid: String(contextId),
    assetid: assetId,
    amount: '1',
    price: String(sellerReceivesCents),
  });

  const res = await fetch('https://steamcommunity.com/market/sellitem/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: `steamLoginSecure=${session.loginSecure}; sessionid=${session.sessionId}`,
      Referer: 'https://steamcommunity.com/my/inventory',
    },
    body: body.toString(),
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.message ?? 'Sell failed');
}

export async function fetchActiveListings(): Promise<SteamListing[]> {
  const cacheKey = 'mylistings';
  const cached = await cacheGet<SteamListing[]>(cacheKey);
  if (cached) return cached;

  const session = await getSession();
  if (!session) return [];

  const res = await fetch('https://steamcommunity.com/market/mylistings/?ajax=1', {
    headers: {
      Cookie: `steamLoginSecure=${session.loginSecure}; sessionid=${session.sessionId}`,
    },
  });
  if (!res.ok) return [];

  const data: SteamMyListingsResponse = await res.json();
  if (!data.success) return [];

  const listings = data.listings ?? [];
  await cacheSet(cacheKey, listings, TTL.LISTINGS);
  return listings;
}

export async function cancelListing(listingId: string): Promise<void> {
  const session = await getSession();
  if (!session) throw new Error('Not logged in');

  const res = await fetch(
    `https://steamcommunity.com/market/removelisting/${listingId}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: `steamLoginSecure=${session.loginSecure}; sessionid=${session.sessionId}`,
        Referer: 'https://steamcommunity.com/market/',
      },
      body: new URLSearchParams({ sessionid: session.sessionId }).toString(),
    },
  );
  if (!res.ok) throw new Error(`Cancel failed: ${res.status}`);
}

export async function fetchExchangeRates(): Promise<Record<string, number>> {
  const cacheKey = 'exchangerates';
  const cached = await cacheGet<Record<string, number>>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=USD');
    if (!res.ok) throw new Error('Exchange rate fetch failed');
    const data = await res.json();
    const rates: Record<string, number> = { USD: 1, ...data.rates };
    await cacheSet(cacheKey, rates, TTL.EXCHANGE_RATE);
    return rates;
  } catch {
    return { USD: 1, IDR: 16000, EUR: 0.92, GBP: 0.79, SGD: 1.35, MYR: 4.7, AUD: 1.55 };
  }
}

export function convertPrice(
  usd: number,
  currency: string,
  rates: Record<string, number>,
): number {
  return usd * (rates[currency] ?? 1);
}
