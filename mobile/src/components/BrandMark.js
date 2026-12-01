/**
 * The Spentra brand mark: the wallet logo from `screens&logo/spentra logo.png`.
 *
 * Used on the splash screen, in the dashboard header and on the profile card.
 */

import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { useStyles, useTheme } from '../theme';

const LOGO_SOURCE = require('../../assets/spentra-logo.png');

export default function BrandMark({
  size = 40,
  backgroundColor,
  borderColor,
  borderRadius,
  padded = true,
  style,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const radiusValue = borderRadius === undefined ? Math.round(size / 3) : borderRadius;
  const bubbleColor = backgroundColor === undefined ? colors.blue50 : backgroundColor;
  const outlineColor = borderColor === undefined ? colors.blue100 : borderColor;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radiusValue,
          backgroundColor: bubbleColor,
          borderColor: outlineColor,
        },
        style,
      ]}
    >
      <Image
        source={LOGO_SOURCE}
        style={{
          width: padded ? size * 0.72 : size,
          height: padded ? size * 0.72 : size,
          borderRadius: padded ? radiusValue * 0.6 : radiusValue,
        }}
        resizeMode="contain"
        accessibilityLabel="Spentra logo"
      />
    </View>
  );
}

const createStyles = ({ radius }) =>
  StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    overflow: 'hidden',
    borderRadius: radius.md,
  },
});
