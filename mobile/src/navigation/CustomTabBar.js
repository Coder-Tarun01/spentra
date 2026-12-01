/**
 * Custom bottom navigation bar with the exact look of the design previews:
 * white background, `border-t border-slate-200`, four items with a 20px icon
 * and a 10px label (filled icon + blue label when active).
 */

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CalendarCheck, Receipt, SquaresFour, User } from 'phosphor-react-native';

import { useStyles, useTheme } from '../theme';

const TAB_META = {
  Dashboard: { label: 'Dashboard', Icon: SquaresFour },
  Transactions: { label: 'Transactions', Icon: Receipt },
  DailyBudget: { label: 'Daily Budget', Icon: CalendarCheck },
  Profile: { label: 'Profile', Icon: User },
};

export default function CustomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const { colors, spacing, text } = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.sm) },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const meta = TAB_META[route.name] || { label: route.name, Icon: SquaresFour };
        const { Icon } = meta;
        const color = isFocused ? colors.blue600 : colors.slate400;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={
              descriptors[route.key]?.options?.tabBarAccessibilityLabel || meta.label
            }
            style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}
          >
            <Icon size={20} color={color} weight={isFocused ? 'fill' : 'regular'} />
            <Text
              style={[
                text.tabLabel,
                { color, fontFamily: isFocused ? text.greetingName.fontFamily : text.tabLabel.fontFamily },
              ]}
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors, SCREEN_PADDING, spacing }) =>
  StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: spacing.sm + 2,
    paddingHorizontal: SCREEN_PADDING,
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  tabPressed: {
    opacity: 0.7,
  },
});
