/** Unit tests for the CSV export helper. */

import { csvFileName, transactionsToCsv } from '../src/utils/csv';

const TRANSACTIONS = [
  {
    id: 1,
    title: 'Swiggy Food Delivery',
    amount: 450,
    category: 'Food',
    type: 'expense',
    date: '2026-10-24T20:30:00',
  },
  {
    id: 2,
    title: 'Freelance Project',
    amount: 5000,
    category: 'Freelance',
    type: 'income',
    date: '2026-10-24T13:15:00',
  },
];

describe('transactionsToCsv', () => {
  it('writes a header row plus one row per transaction', () => {
    const lines = transactionsToCsv(TRANSACTIONS).split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('Date,Title,Category,Type,Amount');
    expect(lines[1]).toBe('2026-10-24 20:30:00,Swiggy Food Delivery,Food,expense,450.00');
    expect(lines[2]).toContain('Freelance Project,Freelance,income,5000.00');
  });

  it('escapes commas and quotes', () => {
    const csv = transactionsToCsv([
      {
        id: 3,
        title: 'Lunch, tea "special"',
        amount: 120.5,
        category: 'Food',
        type: 'expense',
        date: '2026-10-24T12:00:00',
      },
    ]);
    expect(csv).toContain('"Lunch, tea ""special"""');
  });

  it('handles an empty list', () => {
    expect(transactionsToCsv([])).toBe('Date,Title,Category,Type,Amount');
  });
});

describe('csvFileName', () => {
  it('names the file after the export date', () => {
    expect(csvFileName(new Date(2026, 9, 24))).toBe('spentra-transactions-2026-10-24.csv');
  });
});
