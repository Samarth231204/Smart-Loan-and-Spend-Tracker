import { describe, it, expect } from 'vitest';
import { calculateEmi, buildSchedule, getLoanPlan } from '../../src/services/emiService.js';

describe('calculateEmi', () => {
  it('matches the known textbook value (₹1,00,000 @ 10% for 12 months)', () => {
    expect(calculateEmi(100000, 10, 12)).toBe(8791.59);
  });

  it('handles 0% interest as principal / months (no divide-by-zero)', () => {
    expect(calculateEmi(120000, 0, 12)).toBe(10000);
  });

  it('keeps paise precision for micro-loans (₹100 @ 5% for 36 months)', () => {
    expect(calculateEmi(100, 5, 36)).toBe(3);
  });

  it('handles extremely high interest (₹10,000 @ 120% for 12 months)', () => {
    expect(calculateEmi(10000, 120, 12)).toBe(1467.63);
  });

  it('handles a tiny rate without precision loss (0.01% is just above P / n)', () => {
    expect(calculateEmi(120000, 0.01, 12)).toBe(10000.54);
  });

  it('handles the smallest allowed loan (₹100 @ 0% for 1 month)', () => {
    expect(calculateEmi(100, 0, 1)).toBe(100);
  });

  it('handles a 1-month tenure as principal + one month of interest', () => {
    expect(calculateEmi(10000, 12, 1)).toBe(10100);
  });

  it.each([
    ['negative amount', -1000, 10, 12],
    ['zero amount', 0, 10, 12],
    ['NaN amount', NaN, 10, 12],
    ['negative rate', 100000, -5, 12],
    ['zero months', 100000, 10, 0],
    ['fractional months', 100000, 10, 6.5],
  ])('rejects %s', (_label, principal, rate, months) => {
    expect(() => calculateEmi(principal, rate, months)).toThrow();
  });
});

describe('buildSchedule', () => {
  it('has one row per month and ends with a balance of exactly 0', () => {
    const schedule = buildSchedule(100000, 10, 12);
    expect(schedule).toHaveLength(12);
    expect(schedule.at(-1).balance).toBe(0);
  });

  it('splits the first instalment into interest on the full balance + principal', () => {
    const [first] = buildSchedule(100000, 10, 12);
    expect(first).toEqual({ month: 1, emi: 8791.59, principal: 7958.26, interest: 833.33, balance: 92041.74 });
  });

  it('principal parts add up to exactly the loan amount (no floating-point drift)', () => {
    const schedule = buildSchedule(5000000, 8.5, 240);
    const totalPaise = schedule.reduce((sum, row) => sum + Math.round(row.principal * 100), 0);
    expect(totalPaise).toBe(500000000);
  });

  it('spreads rounding so every instalment is within 1 paisa of the EMI', () => {
    const schedule = buildSchedule(100000, 0, 3);
    expect(schedule.map((r) => r.emi).sort()).toEqual([33333.33, 33333.33, 33333.34]);
  });

  it.each([
    ['high rate × long tenure (no balloon)', 1000, 50, 600],
    ['EMI rounded up × many months (no ₹0 rows)', 100, 0, 600],
    ['the largest allowed loan', 1_000_000_000, 200, 600],
  ])('stays a level schedule for %s', (_label, principal, rate, months) => {
    const emi = calculateEmi(principal, rate, months);
    const schedule = buildSchedule(principal, rate, months);
    expect(schedule).toHaveLength(months);
    expect(schedule.at(-1).balance).toBe(0);
    for (const row of schedule) expect(Math.abs(row.emi - emi)).toBeLessThanOrEqual(0.011);
  });

  it('interest decreases and principal increases every month', () => {
    const schedule = buildSchedule(100000, 10, 12);
    for (let i = 1; i < schedule.length - 1; i++) {
      expect(schedule[i].interest).toBeLessThan(schedule[i - 1].interest);
      expect(schedule[i].principal).toBeGreaterThan(schedule[i - 1].principal);
    }
  });
});

describe('getLoanPlan', () => {
  it('returns EMI, totals and the schedule together', () => {
    const plan = getLoanPlan(100000, 10, 12);
    expect(plan.emi).toBe(8791.59);
    expect(plan.totalPayment).toBe(105499.06);
    expect(plan.totalInterest).toBe(5499.06);
    expect(plan.schedule).toHaveLength(12);
  });

  it.each([
    [100, 5, 36],
    [10000, 120, 12],
    [1000, 50, 600],
    [5000000, 8.5, 240],
  ])('keeps totals consistent for ₹%s at a rate of %s over %s months', (principal, rate, months) => {
    const plan = getLoanPlan(principal, rate, months);
    const paidPaise = plan.schedule.reduce((sum, row) => sum + Math.round(row.emi * 100), 0);
    expect(Math.round(plan.totalPayment * 100)).toBe(paidPaise);
    expect(Math.round((plan.totalPayment - plan.totalInterest) * 100)).toBe(principal * 100);
  });
});