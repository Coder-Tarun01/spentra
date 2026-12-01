/**
 * Screen header used by every tab, replicating the `px-6 py-3` white bar with
 * a `border-b border-slate-100` divider from the design previews.
 *
 * The top padding includes the device safe-area inset so the header never hides
 * under the status bar / punch-hole camera (Android runs edge-to-edge by
 * default in this SDK).
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles, useTheme } from '../theme';

export function HeaderIconButton({ children, onPress, showDot = false, accessibilityLabel }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconButton,
        pressed && { backgroundColor: colors.slate100 },
      ]}
    >
      {children}
      {showDot ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

export default function AppHeader({ left, title, subtitle, right, onTitlePress }) {
  const insets = useSafeAreaInsets();
  const { spacing, text } = useTheme();
  const styles = useStyles(createStyles);
  const containerStyle = [styles.container, { paddingTop: insets.top + spacing.md }];

  const content =
    left || (
      <View style={styles.titleWrap}>
        {subtitle ? <Text style={text.greeting}>{subtitle}</Text> : null}
        <Text style={text.screenTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
    );

  const body = (
    <View style={styles.row}>
      <View style={styles.left}>{content}</View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );

  if (onTitlePress) {
    return (
      <Pressable onPress={onTitlePress} style={containerStyle}>
        {body}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{body}</View>;
}

const createStyles = ({ colors, radius, SCREEN_PADDING, spacing }) =>
  StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.slate100,
    paddingHorizontal: SCREEN_PADDING,
    paddingBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  titleWrap: {
    flex: 1,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.slate50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.rose500,
  },
});
