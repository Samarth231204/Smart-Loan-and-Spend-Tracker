import { describe, it, expect } from 'vitest';
import { formatINR } from './format.js';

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