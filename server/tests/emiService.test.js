import { describe, it, expect } from 'vitest';
import { calculateEmi, buildSchedule, getLoanPlan } from '../src/services/emiService.js';

describe('calculateEmi', () => {
  it('matches the known textbook value (₹1,00,000 @ 10% for 12 months)', () => {
    expect(calculateEmi(100000, 10, 12)).toBe(8791.59);
  });

  it('handles 0% interest as principal / months (no divide-by-zero)', () => {
    expect(calculateEmi(120000, 0, 12)).toBe(10000);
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

  it('last instalment absorbs rounding leftovers', () => {
    const schedule = buildSchedule(100000, 0, 3);
    expect(schedule.map((r) => r.emi)).toEqual([33333.33, 33333.33, 33333.34]);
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
    expect(plan.totalPayment).toBe(105499.05);
    expect(plan.totalInterest).toBe(5499.05);
    expect(plan.schedule).toHaveLength(12);
  });
});