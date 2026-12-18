import { describe, it, expect } from 'vitest';
import { parseTransactionsCsv } from '../src/services/csvParser.js';

const csv = (...rows) => ['date,description,amount', ...rows].join('\n');

describe('parseTransactionsCsv', () => {
  it('parses valid rows into ISO dates and integer paise', () => {
    const { valid, invalid } = parseTransactionsCsv(csv('2026-01-05,Swiggy order,-450.50', '15/01/2026,Salary,"50,000"'));
    expect(invalid).toEqual([]);
    expect(valid).toEqual([
      { date: '2026-01-05', description: 'Swiggy order', amountPaise: -45050 },
      { date: '2026-01-15', description: 'Salary', amountPaise: 5000000 },
    ]);
  });

  it('tolerates header case, extra spaces, a BOM and blank lines', () => {
    const text = '\uFEFF Date , DESCRIPTION ,Amount\n\n2026-01-05, Uber ,-200\n';
    expect(parseTransactionsCsv(text).valid).toEqual([{ date: '2026-01-05', description: 'Uber', amountPaise: -20000 }]);
  });

  it.each([
    ['a non-existent date', '2026-02-30,Rent,-15000', /Invalid date/],
    ['an unsupported date format', 'Jan 5 2026,Rent,-15000', /Invalid date/],
    ['a non-numeric amount', '2026-01-05,Rent,abc', /not a number/],
    ['a missing amount', '2026-01-05,Rent,', /not a number/],
    ['a zero amount', '2026-01-05,Rent,0', /cannot be zero/],
    ['an empty description', '2026-01-05,,-100', /Description is empty/],
  ])('flags %s with its line number and reason', (_label, row, reason) => {
    const { valid, invalid } = parseTransactionsCsv(csv(row));
    expect(valid).toEqual([]);
    expect(invalid[0].line).toBe(2);
    expect(invalid[0].reason).toMatch(reason);
  });

  it('keeps valid rows when others in the same file are invalid', () => {
    const { valid, invalid } = parseTransactionsCsv(csv('2026-01-05,Rent,-15000', 'bad,row,x', '2026-01-06,Zomato,-300'));
    expect(valid).toHaveLength(2);
    expect(invalid).toEqual([{ line: 3, reason: expect.stringMatching(/Invalid date/) }]);
  });

  it('flags duplicate rows inside the same file', () => {
    const { valid, invalid } = parseTransactionsCsv(csv('2026-01-05,Rent,-15000', '2026-01-05,Rent,-15000'));
    expect(valid).toHaveLength(1);
    expect(invalid[0]).toEqual({ line: 3, reason: 'Duplicate of an earlier row in this file' });
  });

  it('rejects a file missing a required column', () => {
    expect(() => parseTransactionsCsv('date,amount\n2026-01-05,-100')).toThrow(/must have columns/);
  });

  it('rejects malformed CSV instead of crashing', () => {
    expect(() => parseTransactionsCsv(csv('2026-01-05,"unclosed quote,-100'))).toThrow(/Could not read CSV/);
  });

  it('returns no rows for a header-only file', () => {
    expect(parseTransactionsCsv('date,description,amount\n')).toEqual({ valid: [], invalid: [] });
  });
});