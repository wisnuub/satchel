import type { Game, SteamInventoryItem, CartItem } from '../types/steam';

export type OnboardingStackParams = {
  OnboardingLogin: undefined;
  OnboardingCurrency: { steamId: string; countryCode?: string };
  OnboardingLanguage: undefined;
};

export type MainTabParams = {
  Home: undefined;
  Listings: undefined;
  Settings: undefined;
};

export type RootStackParams = {
  Onboarding: undefined;
  MainTabs: undefined;
  Inventory: { game: Game };
  SellModal: { item: SteamInventoryItem };
  CartScreen: { items: CartItem[]; quickSell?: boolean };
};
