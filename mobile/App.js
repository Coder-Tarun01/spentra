/**
 * Spentra - personal finance manager.
 *
 * Wires the Inter font, the global Spentra state provider, the light/dark
 * theme (driven by the "Dark Mode Theme" preference on the Profile screen) and
 * React Navigation together. The four tabs live in
 * `src/navigation/MainTabs.js`.
 */

import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BrandMark from './src/components/BrandMark';
import BiometricGuard from './src/components/BiometricGuard';
import { AlertProvider } from './src/context/AlertContext';
import { SpentraProvider, useSpentra } from './src/context/SpentraContext';
import RootNavigator, { createNavigationTheme } from './src/navigation/RootNavigator';
import { DARK, LIGHT, ThemeProvider, useTheme, useStyles } from './src/theme';

/**
 * Only the four Inter weights the design uses are bundled (importing the
 * `@expo-google-fonts/inter` root would pull in all 18 files, ~6 MB).
 */
const FONTS = {
  Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
  Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
};

function FontLoadingScreen() {
  const { colors, spacing } = useTheme();
  const styles = useStyles(createBootStyles);
  return (
    <View style={styles.boot}>
      <BrandMark size={96} borderRadius={28} />
      <Text style={styles.bootTitle}>Spentra</Text>
      <ActivityIndicator color={colors.blue600} style={styles.bootSpinner} />
    </View>
  );
}

/** Reads the persisted preference and provides the matching theme. */
function ThemedApp() {
  const { settings } = useSpentra();
  const mode = settings?.dark_mode_enabled ? DARK : LIGHT;

  return (
    <ThemeProvider mode={mode}>
      <AlertProvider>
        <ThemedNavigation />
      </AlertProvider>
    </ThemeProvider>
  );
}

function ThemedNavigation() {
  const { isDark } = useTheme();
  const navigationTheme = useMemo(() => createNavigationTheme(isDark), [isDark]);

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONTS);

  // Render as soon as the fonts are ready (or if they failed, so the app still
  // works with the platform default typeface).
  if (!fontsLoaded && !fontError) {
    return (
      <SafeAreaProvider>
        <ThemeProvider mode={LIGHT}>
          <StatusBar style="dark" />
          <FontLoadingScreen />
        </ThemeProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SpentraProvider>
        <BiometricGuard>
          <ThemedApp />
        </BiometricGuard>
      </SpentraProvider>
    </SafeAreaProvider>
  );
}

const createBootStyles = ({ colors, spacing }) =>
  StyleSheet.create({
    boot: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bootTitle: {
      marginTop: spacing.lg,
      fontSize: 26,
      letterSpacing: -0.6,
      color: colors.textPrimary,
    },
    bootSpinner: {
      marginTop: spacing.xl,
    },
  });
