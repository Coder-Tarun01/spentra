/**
 * Splash screen with the Spentra wallet logo while the first API payloads are
 * loading. Moves on to the tabs or auth screen as soon as the context is ready.
 */

import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { APP_NAME, APP_TAGLINE, API_ORIGIN } from '../config';
import BrandMark from '../components/BrandMark';
import { useSpentra, STATUS_READY, STATUS_ERROR } from '../context/SpentraContext';
import { STACK_ROUTES } from '../navigation/routes';
import { useStyles, useTheme } from '../theme';

export default function SplashScreen({ navigation }) {
  const { status, loggedOut, user, bootstrap } = useSpentra();
  const { colors, text } = useTheme();
  const styles = useStyles(createStyles);
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.86)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, scale]);

  useEffect(() => {
    if (status === STATUS_READY) {
      if (loggedOut || !user) {
        navigation.replace(STACK_ROUTES.AUTH);
      } else {
        navigation.replace(STACK_ROUTES.MAIN);
      }
    }
  }, [navigation, status, loggedOut, user]);

  const hasError = status === STATUS_ERROR;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.content, { opacity: fade, transform: [{ scale }] }]}
      >
        <BrandMark size={112} borderRadius={32} backgroundColor={colors.blue50} />
        <Text style={styles.title}>{APP_NAME}</Text>
        <Text style={styles.tagline}>{APP_TAGLINE}</Text>

        {hasError ? (
          <View style={styles.errorBox}>
            <Text style={[text.bodyMuted, styles.errorText]}>
              Cannot reach the API at {API_ORIGIN}
            </Text>
            <Text
              style={[text.link, styles.retry]}
              onPress={bootstrap}
              accessibilityRole="button"
            >
              Tap to retry
            </Text>
            <Text
              style={[text.caption, styles.retry]}
              onPress={() => {
                if (loggedOut || !user) {
                  navigation.replace(STACK_ROUTES.AUTH);
                } else {
                  navigation.replace(STACK_ROUTES.MAIN);
                }
              }}
              accessibilityRole="button"
            >
              Continue offline
            </Text>
          </View>
        ) : (
          <ActivityIndicator color={colors.blue600} style={styles.spinner} />
        )}
      </Animated.View>

      <Text style={styles.footer}>Personal finance, beautifully split</Text>
    </View>
  );
}

const createStyles = ({ colors, spacing, text }) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      alignItems: 'center',
      paddingHorizontal: spacing.xxl,
    },
    title: {
      marginTop: spacing.lg,
      fontFamily: text.screenTitle.fontFamily,
      fontSize: 28,
      letterSpacing: -0.6,
      color: colors.textPrimary,
    },
    tagline: {
      marginTop: spacing.xs,
      color: colors.textSecondary,
      textAlign: 'center',
    },
    spinner: {
      marginTop: spacing.xxl,
    },
    errorBox: {
      marginTop: spacing.xxl,
      alignItems: 'center',
      gap: spacing.sm,
    },
    errorText: {
      textAlign: 'center',
    },
    retry: {
      paddingVertical: spacing.xs,
    },
    footer: {
      position: 'absolute',
      bottom: spacing.xxl,
      fontSize: 12,
      color: colors.textMuted,
    },
  });
