/** Screen shell: white background + horizontal padding from the previews. */

import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { useStyles, useTheme } from '../theme';

export default function ScreenContainer({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  contentContainerStyle,
  style,
  footer,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colors.blue600}
      colors={[colors.blue600]}
    />
  ) : undefined;

  if (!scroll) {
    return (
      <View style={[styles.root, style]}>
        <View style={[styles.staticContent, contentContainerStyle]}>{children}</View>
        {footer}
      </View>
    );
  }

  return (
    <View style={[styles.root, style]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

const createStyles = ({ colors, SCREEN_PADDING, spacing }) =>
  StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  staticContent: {
    flex: 1,
    paddingHorizontal: SCREEN_PADDING,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
});
