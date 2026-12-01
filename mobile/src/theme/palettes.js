/**
 * Spentra colour palettes.
 *
 * Two complete palettes with **identical keys** so every component can keep
 * using the same token names (`colors.slate50`, `colors.emerald600`, ...) while
 * the active palette is swapped at runtime by `ThemeProvider`.
 *
 * Three extra semantic tokens resolve the two places where a raw Tailwind name
 * is ambiguous:
 *   - `background`  page/canvas colour          (replaces "white" as a surface)
 *   - `card`        raised card surface         (replaces "white" as a surface)
 *   - `onAccent`    text/icons on coloured surfaces (always white)
 */

export const lightColors = {
  // surfaces
  background: '#FFFFFF',
  card: '#FFFFFF',
  surface: '#F8FAFC',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  onAccent: '#FFFFFF',

  // text
  textPrimary: '#1E293B',
  textSecondary: '#334155',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',

  white: '#FFFFFF',
  transparent: 'transparent',

  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1E293B',
  slate900: '#0F172A',

  blue50: '#EFF6FF',
  blue100: '#DBEAFE',
  blue200: '#BFDBFE',
  blue300: '#93C5FD',
  blue400: '#60A5FA',
  blue500: '#3B82F6',
  blue600: '#2563EB',
  blue700: '#1D4ED8',

  indigo100: '#E0E7FF',
  indigo500: '#6366F1',
  indigo600: '#4F46E5',
  indigo700: '#4338CA',

  emerald50: '#ECFDF5',
  emerald100: '#D1FAE5',
  emerald200: '#A7F3D0',
  emerald300: '#6EE7B7',
  emerald400: '#34D399',
  emerald500: '#10B981',
  emerald600: '#059669',
  emerald700: '#047857',

  rose50: '#FFF1F2',
  rose100: '#FFE4E6',
  rose200: '#FECDD3',
  rose300: '#FDA4AF',
  rose400: '#FB7185',
  rose500: '#F43F5E',
  rose600: '#E11D48',

  amber50: '#FFFBEB',
  amber100: '#FEF3C7',
  amber200: '#FDE68A',
  amber400: '#FBBF24',
  amber600: '#D97706',
  amber700: '#B45309',

  orange100: '#FFEDD5',
  orange500: '#F97316',
  orange600: '#EA580C',

  purple100: '#F3E8FF',
  purple500: '#A855F7',
  purple600: '#9333EA',

  sky100: '#E0F2FE',
  sky600: '#0284C7',

  teal100: '#CCFBF1',
  teal600: '#0D9488',

  pink100: '#FCE7F3',
  pink600: '#DB2777',
};

export const lightGradients = {
  primary: ['#2563EB', '#4338CA'],
  dark: ['#0F172A', '#1E293B'],
  blueSoft: ['#3B82F6', '#2563EB'],
};

/**
 * Dark palette. Every key mirrors `lightColors`, but surfaces become deep navy
 * and text/accent colours are lightened so they stay readable on those
 * surfaces. `blue600` deliberately becomes blue-500: it is used both as a
 * button/chip background *and* as an icon colour, and blue-500 works for both.
 */
export const darkColors = {
  // surfaces
  background: '#0B1220',
  card: '#131C2E',
  surface: '#151F32',
  surfaceMuted: '#1E293B',
  border: '#2A3650',
  borderSubtle: '#1E293B',
  onAccent: '#FFFFFF',

  // text
  textPrimary: '#E8EDF5',
  textSecondary: '#A9B6C9',
  textMuted: '#7C8AA0',
  textSubtle: '#8FA0B8',

  white: '#FFFFFF',
  transparent: 'transparent',

  slate50: '#151F32',
  slate100: '#1E293B',
  slate200: '#2A3650',
  slate300: '#3B4A63',
  slate400: '#7C8AA0',
  slate500: '#94A3B8',
  slate600: '#A9B6C9',
  slate700: '#C3CDDB',
  slate800: '#E8EDF5',
  slate900: '#F8FAFC',

  blue50: '#16233B',
  blue100: '#1B3358',
  blue200: '#24446F',
  blue300: '#7EA8F0',
  blue400: '#60A5FA',
  blue500: '#3B82F6',
  blue600: '#3B82F6',
  blue700: '#2563EB',

  indigo100: '#232B5C',
  indigo500: '#818CF8',
  indigo600: '#818CF8',
  indigo700: '#6366F1',

  emerald50: '#12291F',
  emerald100: '#123B32',
  emerald200: '#1C5244',
  emerald300: '#6EE7B7',
  emerald400: '#34D399',
  emerald500: '#10B981',
  emerald600: '#34D399',
  emerald700: '#6EE7B7',

  rose50: '#2A1620',
  rose100: '#3A1D26',
  rose200: '#5A2A38',
  rose300: '#FDA4AF',
  rose400: '#FB7185',
  rose500: '#F43F5E',
  rose600: '#FB7185',

  amber50: '#2A2214',
  amber100: '#3A2E14',
  amber200: '#57431C',
  amber400: '#FBBF24',
  amber600: '#FBBF24',
  amber700: '#FCD34D',

  orange100: '#3A2414',
  orange500: '#FB923C',
  orange600: '#FB923C',

  purple100: '#2E1F45',
  purple500: '#C084FC',
  purple600: '#C084FC',

  sky100: '#12303F',
  sky600: '#38BDF8',

  teal100: '#0F3A38',
  teal600: '#2DD4BF',

  pink100: '#3A1C33',
  pink600: '#F472B6',
};

export const darkGradients = {
  primary: ['#2563EB', '#4338CA'],
  // Slightly lighter than the light-mode card so it still reads as "raised"
  // against the dark canvas.
  dark: ['#1B2A4A', '#121C30'],
  blueSoft: ['#3B82F6', '#1D4ED8'],
};

export default { lightColors, darkColors, lightGradients, darkGradients };
