/**
 * Linear gradient surface used by the hero cards
 * (`bg-gradient-to-br from-blue-600 to-indigo-700` in the previews) with the
 * decorative translucent circle in the bottom-right corner.
 */

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useStyles, useTheme } from '../theme';

export default function GradientCard({
  gradientColors = ['#2563EB', '#4338CA'],
  children,
  style,
  contentStyle,
  radiusValue,
  showGlow = true,
  glowOpacity = 0.1,
  glowSize = 128,
  elevation = 'hero',
}) {
  const { radius, shadow } = useTheme();
  const styles = useStyles(createStyles);
  const cornerRadius = radiusValue === undefined ? radius.lg : radiusValue;
  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.card,
        { borderRadius: cornerRadius },
        elevation === 'hero' ? shadow.hero : elevation === 'card' ? shadow.card : null,
        style,
      ]}
    >
      {showGlow ? (
        <View
          pointerEvents="none"
          style={[
            styles.glow,
            {
              width: glowSize,
              height: glowSize,
              borderRadius: glowSize / 2,
              backgroundColor: `rgba(255,255,255,${glowOpacity})`,
            },
          ]}
        />
      ) : null}
      <View style={contentStyle}>{children}</View>
    </LinearGradient>
  );
}

const createStyles = ({ colors, radius, shadow }) =>
  StyleSheet.create({
  card: {
    padding: 20,
    overflow: 'hidden',
    backgroundColor: colors.blue600,
  },
  glow: {
    position: 'absolute',
    right: -24,
    bottom: -24,
  },
});
