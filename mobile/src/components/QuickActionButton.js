/**
 * The two quick-action buttons of the dashboard
 * (`Add Expense` / `View Analytics`).
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStyles, useTheme } from '../theme';

export default function QuickActionButton({ icon, label, onPress, style }) {
  const { colors, shadow, text } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        shadow.subtle,
        pressed && { backgroundColor: colors.surfaceMuted },
        style,
      ]}
    >
      <View style={styles.iconWrap}>{icon}</View>
      <Text style={text.button} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const createStyles = ({ colors, radius, spacing, text }) =>
  StyleSheet.create({
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
