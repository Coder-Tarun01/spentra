/**
 * Animated toggle switch replicating the `w-9 h-5` blue switch of the
 * Profile screen previews.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';

import { useStyles, useTheme } from '../theme';

const TRACK_WIDTH = 36;
const TRACK_HEIGHT = 20;
const THUMB_SIZE = 16;
const TRAVEL = TRACK_WIDTH - THUMB_SIZE - 4;

export default function ToggleSwitch({
  value = false,
  onValueChange,
  disabled = false,
  activeColor,
  inactiveColor,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const progress = useRef(new Animated.Value(value ? 1 : 0)).current;
  const onColor = activeColor === undefined ? colors.blue600 : activeColor;
  const offColor = inactiveColor === undefined ? colors.slate300 : inactiveColor;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [progress, value]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TRAVEL],
  });

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: Boolean(value), disabled }}
      disabled={disabled}
      onPress={() => onValueChange && onValueChange(!value)}
      style={[
        styles.track,
        { backgroundColor: value ? onColor : offColor },
        disabled && styles.disabled,
      ]}
    >
      <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
    </Pressable>
  );
}

const createStyles = ({ colors, radius }) =>
  StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: radius.pill,
    padding: 2,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    shadowColor: colors.slate900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 3,
    elevation: 2,
  },
  disabled: {
    opacity: 0.5,
  },
});
