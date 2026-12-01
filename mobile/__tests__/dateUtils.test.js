/** Unit tests for the date helpers and transaction grouping. */

import {
  addDays,
  daysBetween,
  daysInMonth,
  formatGroupLabel,
  formatMonthYear,
  formatTime,
  groupByDay,
  isSameDay,
  sortByDateDesc,
  toApiDate,
  toApiDateTime,
} from '../src/utils/dateUtils';

const REFERENCE = new Date(2026, 9, 24, 22, 0, 0); // 24 Oct 2026, 22:00 local

describe('formatTime', () => {
  it('renders a 12 hour clock with AM/PM', () => {
    expect(formatTime('2026-10-24T20:30:00')).toBe('08:30 PM');
    expect(formatTime('2026-10-24T10:00:00')).toBe('10:00 AM');
  });

  it('handles midnight and noon', () => {
    expect(formatTime('2026-10-24T00:15:00')).toBe('12:15 AM');
    expect(formatTime('2026-10-24T12:00:00')).toBe('12:00 PM');
  });
});

describe('formatGroupLabel', () => {
  it('labels today', () => {
    expect(formatGroupLabel(REFERENCE, REFERENCE)).toBe('Today, Oct 24');
  });

  it('labels yesterday', () => {
    expect(formatGroupLabel(addDays(REFERENCE, -1), REFERENCE)).toBe('Yesterday, Oct 23');
  });

  it('uses the full date for older entries', () => {
    expect(formatGroupLabel(new Date(2026, 9, 22), REFERENCE)).toBe('22 Oct 2026');
  });
});

describe('date maths', () => {
  it('counts days in a month including leap years', () => {
    expect(daysInMonth(new Date(2026, 9, 24))).toBe(31);
    expect(daysInMonth(new Date(2026, 1, 10))).toBe(28);
    expect(daysInMonth(new Date(2028, 1, 10))).toBe(29);
  });

  it('measures the distance between days', () => {
    expect(daysBetween(new Date(2026, 9, 22), REFERENCE)).toBe(2);
    expect(daysBetween(REFERENCE, REFERENCE)).toBe(0);
  });

  it('compares calendar days', () => {
    expect(isSameDay('2026-10-24T01:00:00', '2026-10-24T23:00:00')).toBe(true);
    expect(isSameDay('2026-10-24T23:00:00', '2026-10-25T01:00:00')).toBe(false);
  });

  it('formats the month and year', () => {
    expect(formatMonthYear(REFERENCE)).toBe('October 2026');
  });
});

describe('API serialisation', () => {
  it('serialises a date as YYYY-MM-DD', () => {
    expect(toApiDate(REFERENCE)).toBe('2026-10-24');
  });

  it('serialises a local wall clock time so the backend stores the right day', () => {
    expect(toApiDateTime(REFERENCE, 20, 30)).toBe('2026-10-24T20:30:00');
    expect(toApiDateTime(REFERENCE, 9, 5)).toBe('2026-10-24T09:05:00');
  });
});

describe('sortByDateDesc', () => {
  it('orders newest first and falls back to the id', () => {
    const sorted = sortByDateDesc([
      { id: 1, date: '2026-10-22T10:00:00' },
      { id: 2, date: '2026-10-24T20:30:00' },
      { id: 3, date: '2026-10-24T20:30:00' },
      { id: 4, date: '2026-10-23T14:15:00' },
    ]);
    expect(sorted.map((item) => item.id)).toEqual([3, 2, 4, 1]);
  });
});

describe('groupByDay', () => {
  it('builds the chronological sections of the transactions screen', () => {
    const sections = groupByDay(
      [
        { id: 1, title: 'Swiggy', date: '2026-10-24T20:30:00', amount: 450, type: 'expense' },
        { id: 2, title: 'D-Mart', date: '2026-10-23T14:15:00', amount: 2120, type: 'expense' },
        { id: 3, title: 'Petrol', date: '2026-10-22T10:00:00', amount: 500, type: 'expense' },
      ],
      REFERENCE,
    );

    expect(sections).toHaveLength(3);
    expect(sections[0].title).toBe('Today, Oct 24');
    expect(sections[1].title).toBe('Yesterday, Oct 23');
    expect(sections[2].title).toBe('22 Oct 2026');
    expect(sections[0].data[0].title).toBe('Swiggy');
  });

  it('keeps multiple transactions of the same day together', () => {
    const sections = groupByDay(
      [
        { id: 1, date: '2026-10-24T20:30:00' },
        { id: 2, date: '2026-10-24T10:30:00' },
      ],
      REFERENCE,
    );
    expect(sections).toHaveLength(1);
    expect(sections[0].data.map((item) => item.id)).toEqual([1, 2]);
  });

  it('returns an empty array when there is nothing to show', () => {
    expect(groupByDay([], REFERENCE)).toEqual([]);
  });
});
