import { describe, it, expect } from 'vitest';
import { parseTransactionsCsv } from '../../src/services/csvParser.js';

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

  it.each([
    ['a header-only file', 'date,description,amount\n', /no transaction rows/],
    ['an empty file', '', /must have columns/],
  ])('rejects %s', (_label, text, message) => {
    expect(() => parseTransactionsCsv(text)).toThrow(message);
  });

  it('reports real file line numbers even after blank lines', () => {
    const { invalid } = parseTransactionsCsv(csv('2026-01-05,Rent,-15000', '', '', 'bad,row,x'));
    expect(invalid[0].line).toBe(5);
  });

  it.each([
    ['accounting-style negatives', '"(1,250.50)"', -125050],
    ['a rupee sign and spaces', '"₹ 1,250"', 125000],
    ['an explicit plus sign', '+500', 50000],
    ['one decimal place', '-99.5', -9950],
  ])('accepts %s', (_label, amount, paise) => {
    const { valid } = parseTransactionsCsv(csv(`2026-01-05,Test,${amount}`));
    expect(valid[0].amountPaise).toBe(paise);
  });

  it.each([
    ['scientific notation', '1e3', /not a number/],
    ['hex', '0x10', /not a number/],
    ['more than 2 decimals', '10.005', /more than 2 decimal places/],
    ['a lone minus sign', '-', /not a number/],
    ['zero with decimals', '0.00', /cannot be zero/],
  ])('flags %s as an invalid amount', (_label, amount, reason) => {
    const { invalid } = parseTransactionsCsv(csv(`2026-01-05,Test,${amount}`));
    expect(invalid[0].reason).toMatch(reason);
  });

  it('reads slash dates as DD/MM/YYYY (Indian convention)', () => {
    expect(parseTransactionsCsv(csv('03/04/2026,Rent,-100')).valid[0].date).toBe('2026-04-03');
  });

  it('collapses repeated spaces and treats case-only differences as duplicates', () => {
    const { valid, invalid } = parseTransactionsCsv(csv('2026-01-05,Swiggy   Order,-100', '2026-01-05,swiggy order,-100'));
    expect(valid).toEqual([{ date: '2026-01-05', description: 'Swiggy Order', amountPaise: -10000 }]);
    expect(invalid[0]).toEqual({ line: 3, reason: 'Duplicate of an earlier row in this file' });
  });
});