/** Shared small building blocks: section labels, empty states, banners. */

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { WarningCircle } from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

/** `RECENT TRANSACTIONS` style uppercase label. */
export function SectionLabel({ children, style }) {
  const { text } = useTheme();
  return (
    <Text style={[text.sectionLabel, style]}>{children}</Text>
  );
}

/** Grouped container used by the profile settings sections. */
export function GroupCard({ children, style }) {
  const styles = useStyles(createStyles);
  return <View style={[styles.group, style]}>{children}</View>;
}

/** Friendly placeholder for empty lists. */
export function EmptyState({ title, message, action, onAction, icon }) {
  const { text } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.empty}>
      {icon ? <View style={styles.emptyIcon}>{icon}</View> : null}
      <Text style={[text.body, styles.emptyTitle]}>{title}</Text>
      {message ? (
        <Text style={[text.caption, styles.emptyMessage]}>{message}</Text>
      ) : null}
      {action && onAction ? (
        <Pressable onPress={onAction} style={styles.emptyAction}>
          <Text style={text.link}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Inline error banner with an optional retry action. */
export function ErrorBanner({ message, onRetry, onDismiss }) {
  const { colors, text } = useTheme();
  const styles = useStyles(createStyles);
  if (!message) {
    return null;
  }
  return (
    <View style={styles.banner}>
      <WarningCircle size={18} color={colors.rose600} weight="fill" />
      <View style={styles.bannerBody}>
        <Text style={[text.body, { color: colors.rose600 }]}>{message}</Text>
        {onRetry ? (
          <Pressable onPress={onRetry} hitSlop={8}>
            <Text style={[text.link, { color: colors.rose600, marginTop: 4 }]}>
              Tap to retry
            </Text>
          </Pressable>
        ) : null}
      </View>
      {onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={8}>
          <Text style={[text.link, { color: colors.rose600 }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Centered spinner for first loads. */
export function LoadingState({ message = 'Loading your money story...' }) {
  const { colors, spacing, text } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.blue600} size="large" />
      <Text style={[text.caption, { marginTop: spacing.md }]}>{message}</Text>
    </View>
  );
}

const createStyles = ({ colors, radius, spacing }) =>
  StyleSheet.create({
  group: {
    backgroundColor: colors.slate50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate100,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.slate50,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate100,
  },
  emptyIcon: {
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    textAlign: 'center',
  },
  emptyMessage: {
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  emptyAction: {
    marginTop: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.rose50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.rose200,
  },
  bannerBody: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
  },
});
