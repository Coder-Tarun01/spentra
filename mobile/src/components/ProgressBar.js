/** Rounded progress bar used by the summary and daily budget cards. */

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useStyles, useTheme } from '../theme';

export default function ProgressBar({
  percent = 0,
  color,
  trackColor,
  height = 8,
  style,
  rounded = true,
}) {
  const { colors, radius } = useTheme();
  const styles = useStyles(createStyles);
  const fillColor = color === undefined ? colors.blue600 : color;
  const railColor = trackColor === undefined ? colors.slate200 : trackColor;
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: railColor,
          borderRadius: rounded ? radius.pill : 0,
        },
        style,
      ]}
    >
      <View
        style={{
          width: `${clamped}%`,
          height: '100%',
          backgroundColor: fillColor,
          borderRadius: rounded ? radius.pill : 0,
        }}
      />
    </View>
  );
}

const createStyles = ({ radius }) =>
  StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
});
