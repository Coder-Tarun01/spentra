/** Small white metric tile (`Daily Limit`, `Spent Today`, `Remaining`). */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useStyles, useTheme } from '../theme';

export default function StatTile({
  label,
  value,
  valueColor,
  backgroundColor,
  borderColor,
  style,
  onSurface = false,
}) {
  const { colors, text } = useTheme();
  const styles = useStyles(createStyles);
  const tileColor = backgroundColor === undefined ? colors.card : backgroundColor;
  const outline = borderColor === undefined ? colors.borderSubtle : borderColor;
  const amountColor = valueColor === undefined ? colors.textPrimary : valueColor;

  return (
    <View
      style={[
        styles.tile,
        {
          backgroundColor: tileColor,
          borderColor: outline,
          borderWidth: onSurface ? 0 : StyleSheet.hairlineWidth * 2,
        },
        style,
      ]}
    >
      <Text
        style={[text.label, { textAlign: 'center' }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
      <Text
        style={[text.statValue, { color: amountColor, textAlign: 'center', marginTop: 2 }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </View>
  );
}

const createStyles = ({ radius, spacing }) =>
  StyleSheet.create({
  tile: {
    flex: 1,
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
