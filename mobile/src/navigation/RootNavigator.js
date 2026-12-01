/**
 * Root native stack:
 * - Booting: Splash screen
 * - Authenticated: Main tabs + AddTransaction modal
 * - Unauthenticated / Logged Out: Auth screen (Sign in / Sign up)
 *
 * Guaranteed auth protection: When unauthenticated, MainTabs does not exist
 * in the navigator tree, preventing unauthenticated access to tabs.
 */

import {
  DarkTheme,
  DefaultTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import AddTransactionScreen from '../screens/AddTransactionScreen';
import AuthScreen from '../screens/AuthScreen';
import SplashScreen from '../screens/SplashScreen';
import { useSpentra } from '../context/SpentraContext';
import { darkColors, lightColors } from '../theme';
import MainTabs from './MainTabs';
import { STACK_ROUTES } from './routes';

const Stack = createNativeStackNavigator();

// Re-exported for backwards compatibility; new code should import from
// `./routes` so the require cycle stays broken.
export { STACK_ROUTES };

/** React Navigation theme matching the active Spentra palette. */
export function createNavigationTheme(isDark) {
  const base = isDark ? DarkTheme : DefaultTheme;
  const palette = isDark ? darkColors : lightColors;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: palette.blue600,
      background: palette.background,
      card: palette.card,
      text: palette.textPrimary,
      border: palette.border,
      notification: palette.rose500,
    },
  };
}

export default function RootNavigator() {
  const { loggedOut, user } = useSpentra();
  const isAuthenticated = !loggedOut && Boolean(user);

  return (
    <Stack.Navigator
      initialRouteName={STACK_ROUTES.SPLASH}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: lightColors.background },
      }}
    >
      <Stack.Screen
        name={STACK_ROUTES.SPLASH}
        component={SplashScreen}
        options={{ animation: 'fade' }}
      />
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name={STACK_ROUTES.MAIN}
            component={MainTabs}
            options={{ animation: 'fade' }}
          />
          <Stack.Screen
            name={STACK_ROUTES.ADD_TRANSACTION}
            component={AddTransactionScreen}
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
        </>
      ) : (
        <Stack.Screen
          name={STACK_ROUTES.AUTH}
          component={AuthScreen}
          options={{ animation: 'fade' }}
        />
      )}
    </Stack.Navigator>
  );
}
