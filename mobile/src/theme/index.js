/**
 * Single import surface for the Spentra design tokens and theming.
 *
 * Static (light) tokens are exported for tests, tools and any module that runs
 * outside the React tree. Components should use `useTheme()` / `useStyles()` so
 * they follow the active light/dark palette.
 */

// ---- static tokens (light) ------------------------------------------------
export {
  lightColors as colors,
  lightColors,
  darkColors,
  lightGradients as gradients,
  lightGradients,
  darkGradients,
} from './palettes';
export { text, createText, fontFamily, fontSize, lineHeight, systemFont } from './typography';
export { default as spacing, radius, shadow, SCREEN_PADDING, TAB_BAR_HEIGHT } from './layout';

// ---- dynamic theming ------------------------------------------------------
export {
  ThemeProvider,
  ThemeContext,
  useTheme,
  useStyles,
  lightTheme,
  darkTheme,
  LIGHT,
  DARK,
} from './ThemeContext';

/** Legacy `import colors from '../theme'` resolves to the light palette. */
export { lightColors as default } from './palettes';
