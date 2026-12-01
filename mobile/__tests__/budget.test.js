/** Unit tests for the client side budget maths (mirrors the backend rules). */

import {
  STATUS_CAUTION,
  STATUS_EXCEEDED,
  STATUS_ON_TRACK,
  budgetStatus,
  computeDailyBudget,
  computePercent,
  deriveTodayStatus,
  motivationMessage,
  roundMoney,
  statusTheme,
} from '../src/utils/budget';

describe('computeDailyBudget', () => {
  it('splits the salary across the real days of the month', () => {
    expect(computeDailyBudget(30000, 31)).toBe(967.74);
    expect(computeDailyBudget(30000, 30)).toBe(1000);
    expect(computeDailyBudget(29000, 29)).toBe(1000);
  });

  it('guards against invalid input', () => {
    expect(computeDailyBudget(30000, 0)).toBe(0);
    expect(computeDailyBudget(0, 31)).toBe(0);
    expect(computeDailyBudget(undefined, undefined)).toBe(0);
  });
});

describe('computePercent', () => {
  it('returns the share of the limit that was spent', () => {
    expect(computePercent(450, 967.74)).toBeCloseTo(46.5, 1);
    expect(computePercent(1200, 1000)).toBe(120);
  });

  it('handles a zero limit', () => {
    expect(computePercent(0, 0)).toBe(0);
    expect(computePercent(100, 0)).toBe(100);
  });
});

describe('budgetStatus', () => {
  it('is on track up to 60%', () => {
    expect(budgetStatus(0)).toBe(STATUS_ON_TRACK);
    expect(budgetStatus(59.9)).toBe(STATUS_ON_TRACK);
  });

  it('warns between 60% and 100%', () => {
    expect(budgetStatus(60.1)).toBe(STATUS_CAUTION);
    expect(budgetStatus(100)).toBe(STATUS_CAUTION);
  });

  it('reports overspending above 100%', () => {
    expect(budgetStatus(100.1)).toBe(STATUS_EXCEEDED);
    expect(budgetStatus(240)).toBe(STATUS_EXCEEDED);
  });
});

describe('motivationMessage', () => {
  it('mentions the remaining amount while on track', () => {
    const message = motivationMessage({
      status: STATUS_ON_TRACK,
      remaining: 518,
      limit: 968,
      day: 24,
    });
    expect(message).toContain('518');
  });

  it('mentions the overspent amount when exceeded', () => {
    const message = motivationMessage({
      status: STATUS_EXCEEDED,
      remaining: -232,
      limit: 968,
      day: 24,
    });
    expect(message).toContain('232');
  });

  it('asks for a salary when there is no limit yet', () => {
    const message = motivationMessage({
      status: STATUS_ON_TRACK,
      remaining: 0,
      limit: 0,
      day: 1,
    });
    expect(message.toLowerCase()).toContain('salary');
  });

  it('is deterministic for the same day', () => {
    const first = motivationMessage({ status: STATUS_ON_TRACK, remaining: 10, limit: 100, day: 5 });
    const second = motivationMessage({ status: STATUS_ON_TRACK, remaining: 10, limit: 100, day: 5 });
    expect(first).toBe(second);
  });
});

describe('statusTheme', () => {
  it('maps every status to a colour token', () => {
    expect(statusTheme(STATUS_ON_TRACK).text).toBeTruthy();
    expect(statusTheme(STATUS_CAUTION).icon).toBe('warning');
    expect(statusTheme(STATUS_EXCEEDED).label).toBe('Over budget');
    // Unknown values fall back to the on-track theme.
    expect(statusTheme('mystery').key).toBe(STATUS_ON_TRACK);
  });
});

describe('deriveTodayStatus', () => {
  it('computes the today slice used by the daily budget screen', () => {
    const today = deriveTodayStatus({
      monthlySalary: 30000,
      totalDays: 31,
      spentToday: 450,
      day: 24,
      expenseCount: 1,
    });

    expect(today.daily_limit).toBe(967.74);
    expect(today.spent).toBe(450);
    expect(today.remaining).toBe(517.74);
    expect(today.percent_used).toBeCloseTo(46.5, 1);
    expect(today.status).toBe(STATUS_ON_TRACK);
    expect(today.expense_count).toBe(1);
    // The badge rounds to the nearest rupee, matching the design preview.
    expect(today.message).toContain('518');
  });

  it('flags overspending', () => {
    const today = deriveTodayStatus({
      monthlySalary: 30000,
      totalDays: 31,
      spentToday: 1200,
      day: 24,
    });
    expect(today.remaining).toBe(-232.26);
    expect(today.status).toBe(STATUS_EXCEEDED);
  });
});

describe('roundMoney', () => {
  it('rounds to two decimals', () => {
    expect(roundMoney(967.739)).toBe(967.74);
    expect(roundMoney('1000')).toBe(1000);
    expect(roundMoney(null)).toBe(0);
  });
});
