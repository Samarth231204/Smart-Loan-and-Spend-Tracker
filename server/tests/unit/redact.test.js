import { describe, it, expect } from 'vitest';
import { redact } from '../../src/services/redact.js';

describe('redact', () => {
  it.each([
    ['a UPI ID', 'UPI/rahul.s@okaxis/Swiggy', 'UPI/[ID]/Swiggy'],
    ['an email address', 'Refund to priya.k+bank@gmail.com', 'Refund to [ID]'],
    ['a phone number', 'Paytm 9876543210 recharge', 'Paytm [NUMBER] recharge'],
    ['a spaced card number', 'Card 4111 1111 1111 1111 Amazon', 'Card [NUMBER] Amazon'],
    ['an account number', 'NEFT to A/C 50100234567890', 'NEFT to A/C [NUMBER]'],
    ['a PAN', 'Tax paid ABCDE1234F', 'Tax paid [PAN]'],
  ])('masks %s', (_label, input, expected) => {
    expect(redact(input)).toBe(expected);
  });

  it('leaves merchant names and short numbers untouched', () => {
    expect(redact('Zomato order #4521 for 2 people')).toBe('Zomato order #4521 for 2 people');
  });
});