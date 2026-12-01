/** Unit tests for the currency / number formatting helpers. */

import {
  firstNameOf,
  formatCompactCurrency,
  formatCurrency,
  formatCurrencyPrecise,
  formatNumber,
  formatPercent,
  formatSignedCurrency,
  initialsOf,
  parseAmountInput,
  toAmountInputText,
} from '../src/utils/format';

describe('formatNumber', () => {
  it('uses Indian digit grouping (last 3, then pairs)', () => {
    expect(formatNumber(1234567)).toBe('12,34,567');
    expect(formatNumber(30000)).toBe('30,000');
    expect(formatNumber(100000)).toBe('1,00,000');
    expect(formatNumber(999)).toBe('999');
  });

  it('supports decimals', () => {
    expect(formatNumber(967.74, 2)).toBe('967.74');
    expect(formatNumber(123456.5, 2)).toBe('1,23,456.50');
  });

  it('keeps the sign in front of the grouped digits', () => {
    expect(formatNumber(-2120)).toBe('-2,120');
  });

  it('treats invalid input as zero', () => {
    expect(formatNumber(undefined)).toBe('0');
    expect(formatNumber('not-a-number')).toBe('0');
  });
});

describe('formatCurrency', () => {
  it('prefixes the rupee symbol', () => {
    expect(formatCurrency(30000)).toBe('₹30,000');
    expect(formatCurrency(0)).toBe('₹0');
  });

  it('supports two decimals for the daily allowance', () => {
    expect(formatCurrencyPrecise(967.74)).toBe('₹967.74');
  });
});

describe('formatSignedCurrency', () => {
  it('marks expenses with a minus sign', () => {
    expect(formatSignedCurrency('expense', 450)).toBe('-₹450');
  });

  it('marks income with a plus sign', () => {
    expect(formatSignedCurrency('income', 5000)).toBe('+₹5,000');
  });

  it('always shows the absolute amount', () => {
    expect(formatSignedCurrency('expense', -450)).toBe('-₹450');
  });
});

describe('formatCompactCurrency', () => {
  it('shortens large amounts', () => {
    expect(formatCompactCurrency(1250)).toBe('₹1.3K');
    expect(formatCompactCurrency(150000)).toBe('₹1.5L');
    expect(formatCompactCurrency(25000000)).toBe('₹2.5Cr');
  });

  it('leaves small amounts untouched', () => {
    expect(formatCompactCurrency(450)).toBe('₹450');
  });
});

describe('formatPercent', () => {
  it('renders whole and decimal percentages', () => {
    expect(formatPercent(46.5, 1)).toBe('46.5%');
    expect(formatPercent(38)).toBe('38%');
  });
});

describe('parseAmountInput', () => {
  it('parses plain numbers', () => {
    expect(parseAmountInput('450')).toBe(450);
    expect(parseAmountInput('967.74')).toBe(967.74);
  });

  it('strips currency symbols and separators', () => {
    expect(parseAmountInput('₹30,000')).toBe(30000);
    expect(parseAmountInput('12abc')).toBe(12);
  });

  it('handles empty input', () => {
    expect(parseAmountInput('')).toBe(0);
    expect(parseAmountInput(null)).toBe(0);
  });
});

describe('toAmountInputText', () => {
  it('renders integers without decimals', () => {
    expect(toAmountInputText(30000)).toBe('30000');
  });

  it('keeps two decimals for fractional amounts', () => {
    expect(toAmountInputText(967.74)).toBe('967.74');
  });

  it('returns an empty string for zero so the placeholder shows', () => {
    expect(toAmountInputText(0)).toBe('');
  });
});

describe('name helpers', () => {
  it('extracts the first name for the greeting', () => {
    expect(firstNameOf('Inti Tarun Sai Kumar')).toBe('Inti');
    expect(firstNameOf('')).toBe('there');
  });

  it('builds initials from the first and last word', () => {
    expect(initialsOf('Inti Tarun Sai Kumar')).toBe('IK');
    expect(initialsOf('Tarun')).toBe('TA');
    expect(initialsOf('')).toBe('SP');
  });
});
