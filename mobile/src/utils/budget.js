/**
 * Client side budget maths.
 *
 * These helpers intentionally mirror `backend/app/services/budget.py` so the
 * UI can render optimistic values instantly (while typing a salary) and still
 * agree with the server response.
 */

import { lightColors } from '../theme';
import { formatNumber } from './format';

export const STATUS_ON_TRACK = 'on_track';
export const STATUS_CAUTION = 'caution';
export const STATUS_EXCEEDED = 'exceeded';

/** Thresholds must match `Settings.caution_threshold` / `exceeded_threshold`. */
export const CAUTION_RATIO = 0.6;
export const EXCEEDED_RATIO = 1.0;

export const ON_TRACK_MESSAGES = [
  "You're on track! Save ₹{remaining} more today 🎉",
  "Nice control! ₹{remaining} of today's budget is still yours 💪",
  'Looking good — ₹{remaining} left for today. Keep it up ✨',
  'Budget boss mode! ₹{remaining} still available today 🚀',
  'Great pacing. ₹{remaining} remains in today’s allowance 🎯',
];

export const CAUTION_MESSAGES = [
  'Careful! Only ₹{remaining} left for today ⚠️',
  'Getting close — ₹{remaining} remaining today. Slow down a bit 🙂',
  '₹{remaining} to go today. Maybe skip that extra order? ☕',
];

export const EXCEEDED_MESSAGES = [
  "You're ₹{over} over today's limit. Tomorrow is a fresh start 🌱",
  "Daily limit crossed by ₹{over}. Let's reset tomorrow 💪",
  '₹{over} over budget today — small steps tomorrow will fix it 🔁',
];

export const NO_SALARY_MESSAGE = 'Add your monthly salary to unlock your daily budget 💰';

/** Round to 2 decimals (money). */
export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/**
 * The core rule: split the monthly salary across the real number of days of
 * the current month.
 */
export function computeDailyBudget(monthlySalary, totalDays) {
  const days = Number(totalDays) || 0;
  if (days <= 0) {
    return 0;
  }
  return roundMoney((Number(monthlySalary) || 0) / days);
}

/** Percentage of the limit spent (mirrors the backend rounding). */
export function computePercent(spent, limit) {
  const safeLimit = Number(limit) || 0;
  if (safeLimit <= 0) {
    return (Number(spent) || 0) <= 0 ? 0 : 100;
  }
  return roundMoney(((Number(spent) || 0) / safeLimit) * 100);
}

/** `on_track` | `caution` | `exceeded` for a spend percentage. */
export function budgetStatus(percent) {
  const value = Number(percent) || 0;
  if (value > EXCEEDED_RATIO * 100) {
    return STATUS_EXCEEDED;
  }
  if (value > CAUTION_RATIO * 100) {
    return STATUS_CAUTION;
  }
  return STATUS_ON_TRACK;
}

function pick(messages, day) {
  const index = (Number(day) || 1) % messages.length;
  return messages[index];
}

/** Motivational badge text (same wording as the backend). */
export function motivationMessage({ status, remaining, limit, day = 1 }) {
  if (Number(limit) <= 0) {
    return NO_SALARY_MESSAGE;
  }
  if (status === STATUS_EXCEEDED) {
    const over = Math.abs(Math.min(Number(remaining) || 0, 0));
    return pick(EXCEEDED_MESSAGES, day).replace('{over}', formatNumber(over, 0));
  }
  if (status === STATUS_CAUTION) {
    const left = Math.max(Number(remaining) || 0, 0);
    return pick(CAUTION_MESSAGES, day).replace('{remaining}', formatNumber(left, 0));
  }
  const left = Math.max(Number(remaining) || 0, 0);
  return pick(ON_TRACK_MESSAGES, day).replace('{remaining}', formatNumber(left, 0));
}

/**
 * Visual tokens for each status, matching the emerald / amber / rose badges
 * used in the design previews. Pass the active palette for theme awareness.
 */
export function statusTheme(status, colors = lightColors) {
  switch (status) {
    case STATUS_EXCEEDED:
      return {
        key: STATUS_EXCEEDED,
        label: 'Over budget',
        background: colors.rose50,
        border: colors.rose200,
        text: colors.rose600,
        accent: colors.rose500,
        icon: 'warning-circle',
      };
    case STATUS_CAUTION:
      return {
        key: STATUS_CAUTION,
        label: 'Careful',
        background: colors.amber50,
        border: colors.amber200,
        text: colors.amber700,
        accent: colors.amber400,
        icon: 'warning',
      };
    default:
      return {
        key: STATUS_ON_TRACK,
        label: 'On track',
        background: colors.emerald50,
        border: colors.emerald200,
        text: colors.emerald700,
        accent: colors.emerald500,
        icon: 'check-circle',
      };
  }
}

/**
 * Derive the full "today" slice locally (used for the salary preview before
 * the API responds).
 */
export function deriveTodayStatus({
  monthlySalary,
  totalDays,
  spentToday = 0,
  day = 1,
  expenseCount = 0,
}) {
  const limit = computeDailyBudget(monthlySalary, totalDays);
  const spent = roundMoney(spentToday);
  const remaining = roundMoney(limit - spent);
  const percent = computePercent(spent, limit);
  const status = budgetStatus(percent);
  return {
    daily_limit: limit,
    spent,
    remaining,
    percent_used: percent,
    status,
    message: motivationMessage({ status, remaining, limit, day }),
    expense_count: expenseCount,
  };
}
