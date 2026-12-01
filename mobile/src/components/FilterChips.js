/** Horizontally scrollable filter chip row (`All`, `Income`, `Expenses`, ...). */

import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useStyles, useTheme } from '../theme';

export function FilterChip({ label, active, onPress, style }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      style={({ pressed }) => [
        styles.chip,
        active ? styles.chipActive : styles.chipIdle,
        pressed && !active ? { backgroundColor: colors.slate200 } : null,
        style,
      ]}
    >
      <Text style={active ? styles.labelActive : styles.labelIdle}>{label}</Text>
    </Pressable>
  );
}

export default function FilterChips({ options, activeKey, onChange, style }) {
  const styles = useStyles(createStyles);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, style]}
      keyboardShouldPersistTaps="handled"
    >
      {options.map((option) => (
        <FilterChip
          key={option.key}
          label={option.label}
          active={option.key === activeKey}
          onPress={() => onChange(option.key)}
        />
      ))}
    </ScrollView>
  );
}

const createStyles = ({ colors, radius, spacing, text }) =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingRight: spacing.lg,
    paddingBottom: 2,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.blue600,
    shadowColor: colors.blue700,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  chipIdle: {
    backgroundColor: colors.slate100,
  },
  labelActive: {
    fontFamily: text.pill.fontFamily,
    fontSize: text.pill.fontSize,
    lineHeight: text.pill.lineHeight,
    letterSpacing: text.pill.letterSpacing,
    color: colors.white,
  },
  labelIdle: {
    fontFamily: text.body.fontFamily,
    fontSize: text.pill.fontSize,
    lineHeight: text.pill.lineHeight,
    color: colors.slate600,
  },
});
