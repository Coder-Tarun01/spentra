/** Search input matching the `pl-10 pr-4 py-2.5 bg-slate-50 rounded-xl` field. */

import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { MagnifyingGlass, X } from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

export default function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search transactions (e.g. Swiggy, Salary)...',
  onSubmit,
  style,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={[styles.wrapper, style]}>
      <View style={styles.icon}>
        <MagnifyingGlass size={16} color={colors.slate400} weight="regular" />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.slate400}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
        selectionColor={colors.blue500}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clear}
        >
          <X size={13} color={colors.slate400} weight="bold" />
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = ({ colors, radius, spacing, fontFamily, fontSize }) =>
  StyleSheet.create({
  wrapper: {
    justifyContent: 'center',
  },
  icon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  input: {
    width: '100%',
    paddingLeft: 40,
    paddingRight: 36,
    paddingVertical: 11,
    backgroundColor: colors.slate50,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.slate200,
    borderRadius: radius.md,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    color: colors.slate800,
  },
  clear: {
    position: 'absolute',
    right: spacing.md,
    padding: 2,
  },
});
