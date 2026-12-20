import { describe, it, expect } from 'vitest';
import { categoriseByRules } from '../../src/services/ruleCategoriser.js';

describe('categoriseByRules', () => {
  it.each([
    ['Swiggy order', 'Food'],
    ['ZOMATO DINNER', 'Food'],
    ['House rent', 'Rent'],
    ['Home loan EMI', 'EMI'],
    ['Amazon purchase', 'Shopping'],
    ['IndiGo flight', 'Travel'],
    ['Uber trip', 'Travel'],
    ['Salary credit', 'Other'],
  ])('"%s" → %s', (description, expected) => {
    expect(categoriseByRules(description)).toBe(expected);
  });

  it('matches whole words only ("current" does not contain the word "rent")', () => {
    expect(categoriseByRules('Current account charges')).toBe('Other');
  });

  it('checks EMI before Shopping ("Amazon EMI" is a loan payment)', () => {
    expect(categoriseByRules('Amazon EMI instalment')).toBe('EMI');
  });
});