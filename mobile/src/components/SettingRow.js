/**
 * A row inside the grouped settings cards:
 * `[icon bubble]  label (+ hint)              [value | caret | switch]`
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CaretRight } from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';
import ToggleSwitch from './ToggleSwitch';

export default function SettingRow({
  icon,
  iconBackground,
  label,
  hint,
  value,
  valueColor,
  showCaret = false,
  toggle = false,
  toggleValue = false,
  onToggleChange,
  onPress,
  divider = true,
}) {
  const { colors, text } = useTheme();
  const styles = useStyles(createStyles);
  const bubbleColor = iconBackground === undefined ? colors.blue100 : iconBackground;
  const textColor = valueColor === undefined ? colors.textMuted : valueColor;
  const content = (
    <>
      <View style={styles.left}>
        <View style={[styles.iconBubble, { backgroundColor: bubbleColor }]}>{icon}</View>
        <View style={styles.labelWrap}>
          <Text style={text.body} numberOfLines={1}>
            {label}
          </Text>
          {hint ? (
            <Text style={text.caption} numberOfLines={1}>
              {hint}
            </Text>
          ) : null}
        </View>
      </View>

      {toggle ? (
        <ToggleSwitch value={toggleValue} onValueChange={onToggleChange} />
      ) : value !== undefined && value !== null ? (
        <Text style={[text.bodyMuted, { color: textColor }]}>{value}</Text>
      ) : null}

      {showCaret ? <CaretRight size={14} color={colors.textMuted} weight="regular" /> : null}
    </>
  );

  const rowStyle = [styles.row, divider && styles.divider];

  if (!onPress) {
    return <View style={rowStyle}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [...rowStyle, pressed && { backgroundColor: colors.slate100 }]}
    >
      {content}
    </Pressable>
  );
}

const createStyles = ({ colors, radius, spacing }) =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md + 2,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.slate100,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  iconBubble: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    marginLeft: spacing.md,
    flex: 1,
  },
});
