import { describe, it, expect } from 'vitest';
import { formatINR, formatMonth } from './format.js';

describe('formatINR', () => {
  it.each([
    [123456.5, '₹1,23,456.50'],
    [10_00_000, '₹10,00,000.00'],
    [0, '₹0.00'],
    [-450.5, '-₹450.50'],
  ])('formats %d as %s', (amount, expected) => {
    expect(formatINR(amount)).toBe(expected);
  });
});

describe('formatMonth', () => {
  it.each([
    ['2026-01', 'January 2026'],
    ['2026-12', 'December 2026'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatMonth(input)).toBe(expected);
  });
});