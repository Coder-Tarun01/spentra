/**
 * Spentra typography scale.
 *
 * The design previews use Inter with the Tailwind size scale:
 * `text-[10px]` -> 10, `text-xs` -> 12, `text-sm` -> 14, `text-base` -> 16,
 * `text-lg` -> 18, `text-xl` -> 20, `text-2xl` -> 24.
 *
 * `createText(colors)` builds the presets for the active palette; the exported
 * `text` constant is the light-mode default (used by tests and any module that
 * runs outside the theme provider).
 */

import { Platform } from 'react-native';

import { lightColors } from './palettes';

/** Inter is loaded through `expo-font` in `App.js`. */
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

/** Fallback stack used while the Inter fonts are still loading / unavailable. */
export const systemFont = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'System',
});

export const fontSize = {
  micro: 10,
  tiny: 11,
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
};

export const lineHeight = {
  micro: 13,
  tiny: 14,
  xs: 16,
  sm: 19,
  md: 21,
  lg: 24,
  xl: 26,
  xxl: 30,
};

/**
 * Named text presets for a palette. Every screen composes these instead of
 * hard coding sizes so the whole app stays consistent across themes.
 */
export function createText(colors) {
  return {
    greeting: {
      fontFamily: fontFamily.medium,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textMuted,
    },
    greetingName: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.sm,
      lineHeight: lineHeight.sm,
      color: colors.textPrimary,
    },
    screenTitle: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.md,
      lineHeight: lineHeight.md,
      color: colors.textPrimary,
    },
    cardTitle: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textPrimary,
    },
    sectionTitle: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.sm,
      lineHeight: lineHeight.sm,
      color: colors.textPrimary,
    },
    sectionLabel: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.tiny,
      lineHeight: lineHeight.tiny,
      color: colors.textMuted,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    body: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textSecondary,
    },
    bodyMuted: {
      fontFamily: fontFamily.regular,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textSubtle,
    },
    caption: {
      fontFamily: fontFamily.regular,
      fontSize: fontSize.micro,
      lineHeight: lineHeight.micro,
      color: colors.textMuted,
    },
    label: {
      fontFamily: fontFamily.medium,
      fontSize: fontSize.micro,
      lineHeight: lineHeight.micro,
      color: colors.textMuted,
    },
    amount: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textPrimary,
    },
    amountLarge: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.xxl,
      lineHeight: lineHeight.xxl,
      color: colors.onAccent,
      letterSpacing: -0.5,
    },
    amountMedium: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.lg,
      lineHeight: lineHeight.lg,
      color: colors.onAccent,
    },
    statValue: {
      fontFamily: fontFamily.bold,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textPrimary,
    },
    link: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.blue600,
    },
    button: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.xs,
      lineHeight: lineHeight.xs,
      color: colors.textSecondary,
    },
    pill: {
      fontFamily: fontFamily.semibold,
      fontSize: fontSize.micro,
      lineHeight: lineHeight.micro,
      letterSpacing: 0.4,
    },
    tabLabel: {
      fontFamily: fontFamily.medium,
      fontSize: fontSize.micro,
      lineHeight: lineHeight.micro,
    },
  };
}

/** Light-mode default (kept for modules that run outside the provider). */
export const text = createText(lightColors);

export default text;
