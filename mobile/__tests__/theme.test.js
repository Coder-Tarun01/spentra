/**
 * Light / dark theme coverage.
 *
 * The theme is dynamic: `ThemeProvider` swaps the palette and every component
 * rebuilds its StyleSheet through `useStyles(createStyles)`. These tests pin
 * down (a) the palette contracts, (b) that switching the provider really
 * changes the rendered colours, and (c) that every themed component renders in
 * dark mode without crashing.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import TestRenderer from 'react-test-renderer';

import AppHeader from '../src/components/AppHeader';
import BrandMark from '../src/components/BrandMark';
import CategoryIcon from '../src/components/CategoryIcon';
import FilterChips from '../src/components/FilterChips';
import GradientCard from '../src/components/GradientCard';
import ProgressBar from '../src/components/ProgressBar';
import QuickActionButton from '../src/components/QuickActionButton';
import ScreenContainer from '../src/components/ScreenContainer';
import SearchBar from '../src/components/SearchBar';
import SettingRow from '../src/components/SettingRow';
import StatTile from '../src/components/StatTile';
import ToggleSwitch from '../src/components/ToggleSwitch';
import TransactionRow from '../src/components/TransactionRow';
import {
  EmptyState,
  ErrorBanner,
  GroupCard,
  LoadingState,
  SectionLabel,
} from '../src/components/common';
import {
  DARK,
  LIGHT,
  ThemeProvider,
  darkColors,
  darkGradients,
  darkTheme,
  lightColors,
  lightGradients,
  lightTheme,
  useStyles,
  useTheme,
} from '../src/theme';
import { statusTheme } from '../src/utils/budget';
import { TRANSACTION_FILTERS, categoryMeta } from '../src/utils/categories';

const act = React.act || ((callback) => callback());

const render = (element) => {
  let tree;
  act(() => {
    tree = TestRenderer.create(element);
  });
  return tree;
};

/** Relative luminance (WCAG 2.1) for a `#RRGGBB` string. */
function luminance(hex) {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((offset) => {
    const channel = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/** Contrast ratio between two `#RRGGBB` strings (1 = identical, 21 = max). */
function contrast(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('theme palettes', () => {
  it('exposes the same token names in both palettes', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it('gives every token a concrete colour value', () => {
    [lightColors, darkColors].forEach((palette) => {
      Object.entries(palette).forEach(([, value]) => {
        expect(typeof value).toBe('string');
        expect(value.length).toBeGreaterThan(0);
        if (value !== 'transparent') {
          expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/);
        }
      });
    });
  });

  it('keeps the gradient keys aligned between modes', () => {
    expect(Object.keys(darkGradients).sort()).toEqual(Object.keys(lightGradients).sort());
    Object.keys(lightGradients).forEach((key) => {
      expect(darkGradients[key]).toHaveLength(lightGradients[key].length);
      darkGradients[key].forEach((stop) => expect(stop).toMatch(/^#[0-9A-Fa-f]{6}$/));
    });
  });

  it('keeps `onAccent` white in both modes (text on gradients/buttons)', () => {
    expect(lightColors.onAccent).toBe('#FFFFFF');
    expect(darkColors.onAccent).toBe('#FFFFFF');
    expect(lightColors.white).toBe('#FFFFFF');
    expect(darkColors.white).toBe('#FFFFFF');
  });

  it('darkens surfaces and lightens text in dark mode', () => {
    expect(luminance(darkColors.background)).toBeLessThan(0.05);
    expect(luminance(lightColors.background)).toBeGreaterThan(0.9);

    expect(luminance(darkColors.surface)).toBeGreaterThan(luminance(darkColors.background));
    expect(luminance(darkColors.card)).toBeGreaterThanOrEqual(luminance(darkColors.background));

    expect(luminance(darkColors.textPrimary)).toBeGreaterThan(luminance(darkColors.background));
    expect(luminance(lightColors.textPrimary)).toBeLessThan(luminance(lightColors.background));
  });

  it('keeps body text readable against the canvas (WCAG AA+)', () => {
    expect(contrast(lightColors.textPrimary, lightColors.background)).toBeGreaterThan(7);
    expect(contrast(darkColors.textPrimary, darkColors.background)).toBeGreaterThan(7);
    expect(contrast(lightColors.textMuted, lightColors.background)).toBeGreaterThan(2.5);
    expect(contrast(darkColors.textMuted, darkColors.background)).toBeGreaterThan(2.5);
    expect(contrast(darkColors.onAccent, darkColors.blue600)).toBeGreaterThan(3);
    expect(contrast(lightColors.onAccent, lightColors.blue600)).toBeGreaterThan(3);
  });

  it('keeps the semantic text tokens mapped to the palette', () => {
    expect(lightTheme.mode).toBe(LIGHT);
    expect(darkTheme.mode).toBe(DARK);
    expect(lightTheme.isDark).toBe(false);
    expect(darkTheme.isDark).toBe(true);
    expect(lightTheme.colors).toBe(lightColors);
    expect(darkTheme.colors).toBe(darkColors);
    expect(lightTheme.text.body.color).toBe(lightColors.textSecondary);
    expect(darkTheme.text.body.color).toBe(darkColors.textSecondary);
    expect(darkTheme.text.amountLarge.color).toBe('#FFFFFF');
  });

  it('builds every text preset in both modes', () => {
    const presets = Object.keys(lightTheme.text);
    expect(presets.length).toBeGreaterThan(10);
    expect(Object.keys(darkTheme.text).sort()).toEqual([...presets].sort());
    presets.forEach((preset) => {
      expect(lightTheme.text[preset].fontFamily).toBeDefined();
      expect(darkTheme.text[preset].fontFamily).toBeDefined();
    });
  });
});

describe('theme-aware helpers', () => {
  it('resolves category colours against the active palette', () => {
    const light = categoryMeta('Food', 'expense', false);
    const dark = categoryMeta('Food', 'expense', true);

    expect(light.background).toBe(lightColors.orange100);
    expect(dark.background).toBe(darkColors.orange100);
    expect(light.color).toBe(lightColors.orange600);
    expect(dark.color).toBe(darkColors.orange600);
    expect(light.icon).toBe(dark.icon);
    expect(dark.background).not.toBe(light.background);
  });

  it('resolves status badges against the active palette', () => {
    const light = statusTheme('exceeded', lightColors);
    const dark = statusTheme('exceeded', darkColors);
    expect(dark.background).toBe(darkColors.rose50);
    expect(dark.text).toBe(darkColors.rose600);
    expect(dark.background).not.toBe(light.background);
  });
});

/** Probe used to prove the palette flows through useTheme + useStyles. */
const createProbeStyles = ({ colors, radius }) =>
  StyleSheet.create({
    box: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderRadius: radius.md,
    },
  });

function Probe() {
  const { colors, text } = useTheme();
  const styles = useStyles(createProbeStyles);
  return (
    <View testID="probe" style={styles.box}>
      <Text style={text.body}>{colors.textPrimary}</Text>
    </View>
  );
}

const probeStyle = (mode) => {
  const tree = render(
    <ThemeProvider mode={mode}>
      <Probe />
    </ThemeProvider>,
  );
  return StyleSheet.flatten(tree.root.findByProps({ testID: 'probe' }).props.style);
};

describe('ThemeProvider', () => {
  it('applies the light palette to styles built with useStyles', () => {
    const style = probeStyle(LIGHT);
    expect(style.backgroundColor).toBe(lightColors.background);
    expect(style.borderColor).toBe(lightColors.border);
  });

  it('applies the dark palette to styles built with useStyles', () => {
    const style = probeStyle(DARK);
    expect(style.backgroundColor).toBe(darkColors.background);
    expect(style.borderColor).toBe(darkColors.border);
  });

  it('falls back to the light theme outside of a provider', () => {
    const tree = render(<Probe />);
    const style = StyleSheet.flatten(tree.root.findByProps({ testID: 'probe' }).props.style);
    expect(style.backgroundColor).toBe(lightColors.background);
  });
});

const SAMPLE_TRANSACTION = {
  id: 1,
  title: 'Swiggy',
  category: 'Food',
  type: 'expense',
  amount: 320,
  transaction_date: '2026-10-20',
  note: null,
};

/** One render case per themed component (props mirror real screen usage). */
const COMPONENT_CASES = {
  AppHeader: <AppHeader title="Hi Aarav" subtitle="Welcome back" />,
  BrandMark: <BrandMark size={40} />,
  CategoryIcon: <CategoryIcon iconKey="wallet" />,
  FilterChips: (
    <FilterChips options={TRANSACTION_FILTERS} activeKey="all" onChange={() => {}} />
  ),
  GradientCard: (
    <GradientCard gradientColors={darkGradients.primary}>
      <View />
    </GradientCard>
  ),
  ProgressBar: <ProgressBar percent={42} />,
  QuickActionButton: <QuickActionButton icon={<View />} label="Add Expense" />,
  ScreenContainer: (
    <ScreenContainer>
      <View />
    </ScreenContainer>
  ),
  SearchBar: <SearchBar value="" onChangeText={() => {}} />,
  SettingRow: <SettingRow icon={<View />} label="Dark Mode Theme" hint="Applies instantly" />,
  StatTile: <StatTile label="Spent" value="1,200" />,
  ToggleSwitch: <ToggleSwitch value onValueChange={() => {}} />,
  TransactionRow: <TransactionRow transaction={SAMPLE_TRANSACTION} />,
  SectionLabel: <SectionLabel>Recent Transactions</SectionLabel>,
  GroupCard: (
    <GroupCard>
      <View />
    </GroupCard>
  ),
  EmptyState: <EmptyState title="No transactions" message="Add your first one" />,
  ErrorBanner: <ErrorBanner message="Something went wrong" onRetry={() => {}} />,
  LoadingState: <LoadingState />,
};

describe.each([
  ['light', LIGHT, lightColors],
  ['dark', DARK, darkColors],
])('%s mode rendering', (modeName, mode, palette) => {
  Object.entries(COMPONENT_CASES).forEach(([name, element]) => {
    it(`renders ${name}`, () => {
      const tree = render(<ThemeProvider mode={mode}>{element}</ThemeProvider>);
      expect(tree.toJSON()).toBeTruthy();
      act(() => tree.unmount());
    });
  });

  it('paints the ScreenContainer canvas with the palette background', () => {
    const tree = render(
      <ThemeProvider mode={mode}>
        <ScreenContainer scroll={false}>
          <View />
        </ScreenContainer>
      </ThemeProvider>,
    );
    const backgrounds = tree.root
      .findAll((node) => node.props?.style !== undefined)
      .map((node) => StyleSheet.flatten(node.props.style)?.backgroundColor)
      .filter(Boolean);
    expect(backgrounds).toContain(palette.background);
  });
});
