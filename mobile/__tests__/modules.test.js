/**
 * Module-graph smoke test.
 *
 * Importing each component executes its top-level code, including the
 * `StyleSheet.create` calls that read theme tokens. A wrong or missing import -
 * e.g. `import { radius } from '../theme/colors'` (radius actually lives in
 * `theme/layout`) - leaves a token `undefined` and crashes the app at startup:
 *
 *   [runtime not ready]: TypeError: Cannot read property 'md' of undefined
 *
 * This test catches that class of bug before it ever reaches a device.
 */

import AppHeader, { HeaderIconButton } from '../src/components/AppHeader';
import BrandMark from '../src/components/BrandMark';
import CategoryIcon from '../src/components/CategoryIcon';
import FilterChips, { FilterChip } from '../src/components/FilterChips';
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
import { EMPTY_FILTERS, SpentraProvider, useSpentra } from '../src/context/SpentraContext';
import * as theme from '../src/theme';
import colors from '../src/theme';
import { radius as layoutRadius, spacing } from '../src/theme/layout';
import { CATEGORY_META, TRANSACTION_FILTERS, categoryMeta } from '../src/utils/categories';
import * as budget from '../src/utils/budget';
import * as csv from '../src/utils/csv';
import * as dateUtils from '../src/utils/dateUtils';
import * as format from '../src/utils/format';

const MODULES = {
  AppHeader,
  HeaderIconButton,
  BrandMark,
  CategoryIcon,
  FilterChips,
  FilterChip,
  GradientCard,
  ProgressBar,
  QuickActionButton,
  ScreenContainer,
  SearchBar,
  SettingRow,
  StatTile,
  ToggleSwitch,
  TransactionRow,
  EmptyState,
  ErrorBanner,
  GroupCard,
  LoadingState,
  SectionLabel,
  SpentraProvider,
  useSpentra,
  budget,
  csv,
  dateUtils,
  format,
};

describe('module graph', () => {
  it.each(Object.keys(MODULES))('%s loads without a runtime error', (name) => {
    expect(MODULES[name]).toBeDefined();
  });
});

describe('theme tokens', () => {
  it('exposes every token through the barrel', () => {
    expect(theme.spacing).toBeDefined();
    expect(theme.spacing.md).toBe(12);
    expect(theme.radius).toBeDefined();
    expect(theme.radius.md).toBe(12);
    expect(theme.colors).toBeDefined();
    expect(theme.colors.white).toBe('#FFFFFF');
    expect(theme.text).toBeDefined();
    expect(theme.text.body).toBeDefined();
    expect(theme.gradients).toBeDefined();
  });

  it('exposes the colour palette as the default export', () => {
    expect(colors).toBe(theme.colors);
    expect(colors.white).toBe('#FFFFFF');
    expect(colors.blue600).toBe('#2563EB');
  });

  it('keeps the layout module authoritative for spacing/radius', () => {
    expect(spacing.md).toBe(12);
    expect(layoutRadius.md).toBe(12);
    expect(theme.spacing).toBe(spacing);
    expect(theme.radius).toBe(layoutRadius);
  });
});

describe('category metadata', () => {
  it('provides an icon and colours for every catalogue entry', () => {
    Object.entries(CATEGORY_META).forEach(([name, meta]) => {
      expect(name).toBeTruthy();
      expect(meta.icon).toBeTruthy();
      expect(meta.background).toMatch(/^#/);
      expect(meta.color).toMatch(/^#/);
    });
  });

  it('falls back for unknown categories', () => {
    expect(categoryMeta('Nonsense').icon).toBeTruthy();
    expect(categoryMeta('Nonsense', 'income').icon).toBe('arrow-down-left');
  });

  it('exposes the transaction filter chips', () => {
    expect(TRANSACTION_FILTERS[0].key).toBe('all');
    expect(TRANSACTION_FILTERS.map((chip) => chip.key)).toContain('income');
    expect(TRANSACTION_FILTERS.map((chip) => chip.key)).toContain('category:Food');
  });
});
