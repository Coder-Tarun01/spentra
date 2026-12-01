/** Icon bubble used in every transaction row (`w-10 h-10 rounded-full`). */

import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ArrowDownLeft,
  Bag,
  BookOpen,
  ChartLineUp,
  Coffee,
  FilmSlate,
  FirstAid,
  ForkKnife,
  GasPump,
  House,
  Receipt,
  ShoppingBag,
  Wallet,
} from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

const ICONS = {
  'fork-knife': ForkKnife,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  'gas-pump': GasPump,
  bag: Bag,
  'film-slate': FilmSlate,
  'first-aid': FirstAid,
  house: House,
  'book-open': BookOpen,
  'arrow-down-left': ArrowDownLeft,
  'chart-line-up': ChartLineUp,
  wallet: Wallet,
  coffee: Coffee,
};

/**
 * @param {object} props
 * @param {string} props.iconKey one of the keys of `CATEGORY_META` in
 *        `src/utils/categories.js` (or an icon name returned by the API).
 */
export default function CategoryIcon({
  iconKey = 'wallet',
  size = 40,
  backgroundColor,
  color,
  weight = 'regular',
}) {
  const { colors, radius } = useTheme();
  const styles = useStyles(createStyles);
  const Icon = ICONS[iconKey] || Wallet;
  const glyphSize = Math.round(size * 0.45);
  const bubbleColor = backgroundColor === undefined ? colors.blue100 : backgroundColor;
  const glyphColor = color === undefined ? colors.blue600 : color;

  return (
    <View
      style={[
        styles.bubble,
        {
          width: size,
          height: size,
          borderRadius: radius.pill,
          backgroundColor: bubbleColor,
        },
      ]}
    >
      <Icon size={glyphSize} color={glyphColor} weight={weight} />
    </View>
  );
}

const createStyles = ({ radius }) =>
  StyleSheet.create({
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
