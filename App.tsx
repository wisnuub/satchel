import 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';

import { AppProvider, useApp } from './src/context/AppContext';
import { SteamBridgeProvider } from './src/context/SteamBridgeContext';
import type { RootStackParams, MainTabParams, OnboardingStackParams } from './src/navigation/types';
import { COLORS } from './src/utils/theme';

import OnboardingLoginScreen from './src/screens/OnboardingLoginScreen';
import OnboardingCurrencyScreen from './src/screens/OnboardingCurrencyScreen';
import OnboardingLanguageScreen from './src/screens/OnboardingLanguageScreen';
import HomeScreen from './src/screens/HomeScreen';
import ListingsScreen from './src/screens/ListingsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import InventoryScreen from './src/screens/InventoryScreen';
import SellModal from './src/screens/SellModal';
import CartScreen from './src/screens/CartScreen';

const OnboardingStack = createNativeStackNavigator<OnboardingStackParams>();
const RootStack = createStackNavigator<RootStackParams>();
const Tab = createBottomTabNavigator<MainTabParams>();

function OnboardingNavigator() {
  return (
    <OnboardingStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <OnboardingStack.Screen name="OnboardingLogin" component={OnboardingLoginScreen} />
      <OnboardingStack.Screen name="OnboardingCurrency" component={OnboardingCurrencyScreen} />
      <OnboardingStack.Screen name="OnboardingLanguage" component={OnboardingLanguageScreen} />
    </OnboardingStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: COLORS.textMuted,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Inventory', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🎒</Text> }}
      />
      <Tab.Screen
        name="Listings"
        component={ListingsScreen}
        options={{ tabBarLabel: 'Listings', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>📋</Text> }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Settings', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>⚙️</Text> }}
      />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { settings, loading } = useApp();
  if (loading) return null;

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {!settings.onboardingComplete ? (
        <RootStack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        <>
          <RootStack.Screen name="MainTabs" component={MainTabs} />
          <RootStack.Screen name="Inventory" component={InventoryScreen} options={{ headerShown: false }} />
          <RootStack.Screen
            name="SellModal"
            component={SellModal}
            options={{ presentation: 'modal', headerShown: false }}
          />
          <RootStack.Screen
            name="CartScreen"
            component={CartScreen}
            options={{ headerShown: false }}
          />
        </>
      )}
    </RootStack.Navigator>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SteamBridgeProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <RootNavigator />
        </NavigationContainer>
      </SteamBridgeProvider>
    </AppProvider>
  );
}
