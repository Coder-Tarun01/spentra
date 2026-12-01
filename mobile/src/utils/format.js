/** Currency / number formatting helpers (supports multi-currency). */

import { CURRENCY_SYMBOL } from '../config';

const SYMBOL_MAP = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'د.إ',
  SAR: '﷼',
  CAD: 'CA$',
  AUD: 'A$',
  SGD: 'S$',
  JPY: '¥',
  KWD: 'KD',
};

let activeSymbol = CURRENCY_SYMBOL || '₹';

export function setActiveCurrency(currencyCodeOrSymbol) {
  if (!currencyCodeOrSymbol) return;
  const upper = String(currencyCodeOrSymbol).toUpperCase();
  if (SYMBOL_MAP[upper]) {
    activeSymbol = SYMBOL_MAP[upper];
  } else {
    activeSymbol = currencyCodeOrSymbol;
  }
}

export function getActiveCurrencySymbol() {
  return activeSymbol;
}

/**
 * Format a number using grouping:
 * When using INR (₹), uses Indian digit grouping (last 3, then pairs).
 * For other currencies, uses international 3-digit grouping.
 */
export function formatNumber(value, decimals = 0) {
  const numeric = Number(value);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const negative = safe < 0;
  const fixed = Math.abs(safe).toFixed(decimals);
  const [integerPart, decimalPart] = fixed.split('.');

  let grouped;
  if (activeSymbol === '₹') {
    if (integerPart.length <= 3) {
      grouped = integerPart;
    } else {
      const lastThree = integerPart.slice(-3);
      const remaining = integerPart.slice(0, -3);
      grouped = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
    }
  } else {
    grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  const sign = negative ? '-' : '';
  return decimals > 0 && decimalPart ? `${sign}${grouped}.${decimalPart}` : `${sign}${grouped}`;
}

/** `₹30,000` or `$30,000` */
export function formatCurrency(value, decimals = 0, customSymbol = null) {
  const sym = customSymbol || activeSymbol;
  return `${sym}${formatNumber(value, decimals)}`;
}

/** Two decimals, used for the per-day allowance: `₹967.74` */
export function formatCurrencyPrecise(value, customSymbol = null) {
  return formatCurrency(value, 2, customSymbol);
}

/** `+₹5,000` for income, `-₹450` for expenses. */
export function formatSignedCurrency(type, amount, decimals = 0, customSymbol = null) {
  const sym = customSymbol || activeSymbol;
  const sign = type === 'income' ? '+' : '-';
  return `${sign}${sym}${formatNumber(Math.abs(Number(amount) || 0), decimals)}`;
}

/** Compact label for tight tiles: `₹1.5L`, `₹2.5Cr`, `$1.2M`. */
export function formatCompactCurrency(value, customSymbol = null) {
  const sym = customSymbol || activeSymbol;
  const numeric = Math.abs(Number(value) || 0);
  const sign = Number(value) < 0 ? '-' : '';

  if (sym === '₹') {
    if (numeric >= 10000000) {
      return `${sign}${sym}${(numeric / 10000000).toFixed(1)}Cr`;
    }
    if (numeric >= 100000) {
      return `${sign}${sym}${(numeric / 100000).toFixed(1)}L`;
    }
    if (numeric >= 1000) {
      return `${sign}${sym}${(numeric / 1000).toFixed(1)}K`;
    }
    return `${sign}${sym}${formatNumber(numeric, 0)}`;
  }

  if (numeric >= 1000000000) {
    return `${sign}${sym}${(numeric / 1000000000).toFixed(1)}B`;
  }
  if (numeric >= 1000000) {
    return `${sign}${sym}${(numeric / 1000000).toFixed(1)}M`;
  }
  if (numeric >= 1000) {
    return `${sign}${sym}${(numeric / 1000).toFixed(1)}K`;
  }
  return `${sign}${sym}${formatNumber(numeric, 0)}`;
}

/** Format percentage: `46.5%` or `38%` */
export function formatPercent(value, decimals = 0) {
  const num = Number(value);
  const safe = Number.isFinite(num) ? num : 0;
  return `${decimals > 0 ? safe.toFixed(decimals) : Math.round(safe)}%`;
}

/** Parse raw text input to number: removes symbols and commas. */
export function parseAmountInput(text) {
  if (text === null || text === undefined || text === '') return 0;
  const cleaned = String(text).replace(/[^\d.]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

/** Convert numeric amount to input text value. */
export function toAmountInputText(value) {
  const num = Number(value);
  if (!num || Number.isNaN(num)) return '';
  return String(num);
}

/** Extract first name for greetings: `Inti Tarun Sai Kumar` -> `Inti` */
export function firstNameOf(fullName) {
  if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
    return 'there';
  }
  const parts = fullName.trim().split(/\s+/);
  return parts[0] || 'there';
}

/** Builds initials from the first and last word: `Inti Tarun Sai Kumar` -> `IK`, `Tarun` -> `TA` */
export function initialsOf(fullName) {
  if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
    return 'SP';
  }
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    const single = parts[0].toUpperCase();
    return single.length >= 2 ? single.slice(0, 2) : single;
  }
  const first = parts[0][0].toUpperCase();
  const last = parts[parts.length - 1][0].toUpperCase();
  return `${first}${last}`;
}

/** Human readable transaction date: `Today`, `Yesterday` or `24 Oct 2026`. */
export function formatTransactionDate(isoString) {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return 'Today';
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) {
    return 'Yesterday';
  }

  const day = date.getDate();
  const month = date.toLocaleDateString('en-IN', { month: 'short' });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/** Time badge: `09:30 PM`. */
export function formatTime(isoString) {
  if (!isoString) {
    return '—';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
