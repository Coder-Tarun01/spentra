/**
 * Category presentation metadata.
 *
 * Each category maps to an icon plus a `tint`/`accent` pair of palette keys, so
 * the bubble colours follow the active light/dark theme instead of being frozen
 * at import time.
 */

import { darkColors, lightColors } from '../theme';

/** icon key (see `components/CategoryIcon.js`) + palette keys for the bubble. */
const CATEGORY_STYLES = {
  Food: { icon: 'fork-knife', tint: 'orange100', accent: 'orange600' },
  Groceries: { icon: 'shopping-bag', tint: 'blue100', accent: 'blue600' },
  Bills: { icon: 'receipt', tint: 'purple100', accent: 'purple600' },
  Transport: { icon: 'gas-pump', tint: 'emerald100', accent: 'emerald600' },
  Shopping: { icon: 'bag', tint: 'pink100', accent: 'pink600' },
  Entertainment: { icon: 'film-slate', tint: 'indigo100', accent: 'indigo600' },
  Health: { icon: 'first-aid', tint: 'rose100', accent: 'rose600' },
  Rent: { icon: 'house', tint: 'amber100', accent: 'amber600' },
  Education: { icon: 'book-open', tint: 'teal100', accent: 'teal600' },
  Salary: { icon: 'arrow-down-left', tint: 'emerald100', accent: 'emerald600' },
  Freelance: { icon: 'arrow-down-left', tint: 'emerald100', accent: 'emerald600' },
  Investment: { icon: 'chart-line-up', tint: 'emerald100', accent: 'emerald600' },
  Other: { icon: 'wallet', tint: 'slate100', accent: 'slate600' },
};

const INCOME_FALLBACK = { icon: 'arrow-down-left', tint: 'emerald100', accent: 'emerald600' };

/** Resolve a style entry against a palette. */
function resolve(entry, colors) {
  return { icon: entry.icon, background: colors[entry.tint], color: colors[entry.accent] };
}

/** Every category resolved against the light palette (tests, tools). */
export const CATEGORY_META = Object.fromEntries(
  Object.entries(CATEGORY_STYLES).map(([name, entry]) => [name, resolve(entry, lightColors)]),
);

/**
 * @param {string} category  category name from the API
 * @param {'income'|'expense'} [type]
 * @param {boolean} [isDark] resolve against the dark palette
 */
export function categoryMeta(category, type = 'expense', isDark = false) {
  const colors = isDark ? darkColors : lightColors;
  const entry = CATEGORY_STYLES[category] || (type === 'income' ? INCOME_FALLBACK : CATEGORY_STYLES.Other);
  return resolve(entry, colors);
}

export const EXPENSE_CATEGORIES = [
  'Food',
  'Groceries',
  'Bills',
  'Transport',
  'Shopping',
  'Entertainment',
  'Health',
  'Rent',
  'Education',
  'Other',
];

export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Other'];

/**
 * Filter chips shown on the Transactions screen: the two type filters from the
 * design plus the most used categories.
 */
export const TRANSACTION_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'income', label: 'Income' },
  { key: 'expense', label: 'Expenses' },
  { key: 'category:Food', label: 'Food' },
  { key: 'category:Bills', label: 'Bills' },
  { key: 'category:Groceries', label: 'Groceries' },
  { key: 'category:Transport', label: 'Transport' },
  { key: 'category:Shopping', label: 'Shopping' },
  { key: 'category:Health', label: 'Health' },
];
