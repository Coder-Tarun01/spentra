import React, { createContext, useContext, useMemo } from 'react';

import { darkColors, darkGradients, lightColors, lightGradients } from './palettes';
import { createText, fontFamily, fontSize, lineHeight, systemFont } from './typography';
import { radius, SCREEN_PADDING, shadow, spacing, TAB_BAR_HEIGHT } from './layout';

export const LIGHT = 'light';
export const DARK = 'dark';

/** Build the full theme object for a mode (palette + typography + layout). */
function buildTheme(mode) {
  const isDark = mode === DARK;
  const colors = isDark ? darkColors : lightColors;
  return {
    mode,
    isDark,
    colors,
    gradients: isDark ? darkGradients : lightGradients,
    text: createText(colors),
    spacing,
    radius,
    shadow,
    SCREEN_PADDING,
    TAB_BAR_HEIGHT,
    fontFamily,
    fontSize,
    lineHeight,
    systemFont,
  };
}

export const lightTheme = buildTheme(LIGHT);
export const darkTheme = buildTheme(DARK);

/**
 * Falls back to the light theme so components rendered outside the provider
 * (e.g. the font-loading screen) still work.
 */
const ThemeContext = createContext(lightTheme);

export function ThemeProvider({ mode = LIGHT, children }) {
  const theme = useMemo(() => (mode === DARK ? darkTheme : lightTheme), [mode]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The active theme: `{ mode, isDark, colors, gradients, text, spacing, ... }`. */
export function useTheme() {
  return useContext(ThemeContext);
}

/**
 * Build a StyleSheet from the active theme.
 *
 * `factory` must be a module-scope function so the memo stays stable:
 *   const createStyles = ({ colors, spacing }) => StyleSheet.create({ ... });
 *   const styles = useStyles(createStyles);
 */
export function useStyles(factory) {
  const theme = useTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}

export { ThemeContext };
