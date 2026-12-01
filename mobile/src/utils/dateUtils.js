/**
 * Date helpers.
 *
 * The Spentra API returns naive ISO strings (`2026-10-24T20:30:00`) expressed
 * in the backend application timezone. JavaScript parses an offset-less
 * date-time string as *local* time, which is exactly what a phone in the same
 * timezone needs, so the values can be used directly.
 */

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** Parse an API timestamp / Date into a Date instance. */
export function parseApiDate(value) {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string') {
    return new Date(value);
  }
  return new Date(value);
}

/** Midnight of the given date. */
export function startOfDay(value) {
  const date = parseApiDate(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** True when both values fall on the same calendar day. */
export function isSameDay(a, b) {
  const first = parseApiDate(a);
  const second = parseApiDate(b);
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

/** Whole days between two dates (b - a). */
export function daysBetween(a, b) {
  const first = startOfDay(a).getTime();
  const second = startOfDay(b).getTime();
  return Math.round((second - first) / 86400000);
}

export function addDays(value, amount) {
  const date = startOfDay(value);
  date.setDate(date.getDate() + amount);
  return date;
}

/** Days in the month of `value` (28-31, leap years handled). */
export function daysInMonth(value = new Date()) {
  const date = parseApiDate(value);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** 1-based day of month. */
export function dayIndex(value = new Date()) {
  return parseApiDate(value).getDate();
}

/** `08:30 PM` */
export function formatTime(value) {
  const date = parseApiDate(value);
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours %= 12;
  if (hours === 0) {
    hours = 12;
  }
  return `${String(hours).padStart(2, '0')}:${minutes} ${suffix}`;
}

/** `Oct 24` */
export function formatShortDate(value) {
  const date = parseApiDate(value);
  return `${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** `24 Oct 2026` */
export function formatMediumDate(value) {
  const date = parseApiDate(value);
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** `Saturday, Oct 24` */
export function formatFullDate(value) {
  const date = parseApiDate(value);
  return `${WEEKDAY_LONG[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** `October 2026` */
export function formatMonthYear(value) {
  const date = parseApiDate(value);
  return `${MONTH_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

/** Section heading used by the transactions list. */
export function formatGroupLabel(value, reference = new Date()) {
  const date = parseApiDate(value);
  const diff = daysBetween(date, reference);
  if (diff === 0) {
    return `Today, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
  }
  if (diff === 1) {
    return `Yesterday, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
  }
  if (diff === -1) {
    return `Tomorrow, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
  }
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** `Saturday, Oct 24 • Day 27 of 31` */
export function formatDayProgress(value, totalDays) {
  const date = parseApiDate(value);
  return `${WEEKDAY_LONG[date.getDay()]}, ${MONTH_SHORT[date.getMonth()]} ${date.getDate()} • Day ${date.getDate()} of ${totalDays}`;
}

/** `YYYY-MM-DD` for API query parameters. */
export function toApiDate(value) {
  const date = parseApiDate(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * ISO timestamp for `POST /api/transactions`, built from a local date plus a
 * wall-clock time so the backend stores the expected day.
 */
export function toApiDateTime(value, hour = 12, minute = 0) {
  const date = parseApiDate(value);
  date.setHours(hour, minute, 0, 0);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}T${hh}:${mm}:00`;
}

/** Sort transactions newest first (stable on id for identical timestamps). */
export function sortByDateDesc(transactions) {
  return [...transactions].sort((a, b) => {
    const diff = parseApiDate(b.date).getTime() - parseApiDate(a.date).getTime();
    if (diff !== 0) {
      return diff;
    }
    return (b.id || 0) - (a.id || 0);
  });
}

/**
 * Group transactions into `{ title, data }` sections for `SectionList`,
 * mirroring the chronological groups of the design preview.
 */
export function groupByDay(transactions, reference = new Date()) {
  const sorted = sortByDateDesc(transactions);
  const sections = [];
  let currentKey = null;

  sorted.forEach((transaction) => {
    const key = toApiDate(transaction.date);
    if (key !== currentKey) {
      currentKey = key;
      sections.push({
        key,
        title: formatGroupLabel(transaction.date, reference),
        data: [],
      });
    }
    sections[sections.length - 1].data.push(transaction);
  });

  return sections;
}
