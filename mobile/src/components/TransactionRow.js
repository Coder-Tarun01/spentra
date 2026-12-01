/**
 * A single transaction row.
 *
 * Layout is copied from the previews: icon bubble, title + meta line, amount
 * on the right inside a `bg-slate-50 border border-slate-100 rounded-xl` card.
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStyles, useTheme } from '../theme';
import { categoryMeta } from '../utils/categories';
import { formatSignedCurrency } from '../utils/format';
import CategoryIcon from './CategoryIcon';

export default function TransactionRow({
  transaction,
  metaText,
  onPress,
  onLongPress,
  amountTone = 'rose',
  iconSize = 40,
  style,
}) {
  const { colors, isDark, text } = useTheme();
  const styles = useStyles(createStyles);
  const isIncome = transaction.type === 'income';
  const meta = categoryMeta(transaction.category, transaction.type, isDark);

  const amountColor =
    isIncome || amountTone === 'emerald'
      ? colors.emerald600
      : amountTone === 'slate'
        ? colors.textPrimary
        : colors.rose600;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={`${transaction.title} ${formatSignedCurrency(
        transaction.type,
        transaction.amount,
      )}`}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: colors.surfaceMuted },
        style,
      ]}
    >
      <View style={styles.left}>
        <CategoryIcon
          iconKey={meta.icon}
          size={iconSize}
          backgroundColor={meta.background}
          color={meta.color}
        />
        <View style={styles.textWrap}>
          <Text style={text.cardTitle} numberOfLines={1}>
            {transaction.title}
          </Text>
          <Text style={text.caption} numberOfLines={1}>
            {metaText}
          </Text>
        </View>
      </View>

      <Text style={[text.amount, { color: amountColor }]}>
        {formatSignedCurrency(transaction.type, transaction.amount)}
      </Text>
    </Pressable>
  );
}

const createStyles = ({ colors, radius, spacing }) =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.borderSubtle,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  textWrap: {
    marginLeft: spacing.md,
    flex: 1,
  },
});
