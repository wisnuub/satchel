export type GameId = 730 | 570 | 3678970;

export interface Game {
  id: GameId;
  label: string;
  contextId: number;
}

export const GAMES: Game[] = [
  { id: 730, label: 'Counter-Strike 2', contextId: 2 },
  { id: 570, label: 'Dota 2', contextId: 2 },
  { id: 3678970, label: 'TBH Task Bar Hero', contextId: 2 },
];

export interface SteamAsset {
  appid: number;
  contextid: string;
  assetid: string;
  classid: string;
  instanceid: string;
  amount: string;
}

export interface SteamAction {
  link: string;
  name: string;
}

export interface SteamTag {
  category: string;
  internal_name: string;
  localized_category_name: string;
  localized_tag_name: string;
  color?: string;
}

export interface SteamDescription {
  appid: number;
  classid: string;
  instanceid: string;
  name: string;
  market_name: string;
  market_hash_name: string;
  icon_url: string;
  icon_url_large?: string;
  tradable: 0 | 1;
  marketable: 0 | 1;
  commodity: 0 | 1;
  type: string;
  background_color: string;
  name_color: string;
  tags?: SteamTag[];
  actions?: SteamAction[];
}

export interface SteamInventoryItem {
  assetid: string;
  classid: string;
  instanceid: string;
  amount: number;
  appid: number;
  contextid: string;
  name: string;
  market_name: string;
  market_hash_name: string;
  icon_url: string;
  icon_url_large?: string;
  type: string;
  name_color: string;
  background_color: string;
  tags?: SteamTag[];
  inspect_link?: string;
}

export interface SteamInventoryResponse {
  assets: SteamAsset[];
  descriptions: SteamDescription[];
  total_inventory_count: number;
  success: number;
  rwgrsn: number;
}

export interface SteamPriceData {
  lowest_price_usd: number;
  median_price_usd: number;
  volume: number;
  last_sale_usd?: number;
}

export interface SteamListing {
  listingid: string;
  price: number;
  fee: number;
  publisher_fee_app: number;
  publisher_fee_percent: string;
  asset: {
    appid: number;
    contextid: string;
    assetid: string;
    classid: string;
    instanceid: string;
    icon_url: string;
    amount: string;
    market_hash_name: string;
    name: string;
    type: string;
  };
  time_created: number;
  buyer_pays: number;
}

export interface SteamMyListingsResponse {
  success: boolean;
  pagesize: number;
  total_count: number;
  start: number;
  assets: Record<string, Record<string, Record<string, SteamListing['asset']>>>;
  listings: SteamListing[];
}

export interface SteamPlayerSummary {
  steamid: string;
  personaname: string;
  avatarfull: string;
  loccountrycode?: string;
}

export type Currency = 'USD' | 'IDR' | 'EUR' | 'GBP' | 'SGD' | 'MYR' | 'AUD';

export interface CurrencyInfo {
  code: Currency;
  symbol: string;
  label: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'IDR', symbol: 'Rp', label: 'Indonesian Rupiah' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar' },
  { code: 'MYR', symbol: 'RM', label: 'Malaysian Ringgit' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar' },
];

export const COUNTRY_TO_CURRENCY: Record<string, Currency> = {
  US: 'USD', GB: 'GBP', AU: 'AUD', SG: 'SGD', MY: 'MYR', ID: 'IDR',
  DE: 'EUR', FR: 'EUR', IT: 'EUR', ES: 'EUR', NL: 'EUR', BE: 'EUR',
  AT: 'EUR', PT: 'EUR', FI: 'EUR', IE: 'EUR', GR: 'EUR', LU: 'EUR',
};

export type Language = 'en' | 'id';

export interface AppSettings {
  steamId: string;
  currency: Currency;
  language: Language;
  onboardingComplete: boolean;
  quickSellWarningDismissed: boolean;
}

export interface CartItem {
  item: SteamInventoryItem;
  priceUsd: number;
}
