import { z } from 'zod';

export const emiSchema = z.strictObject({
  principal: z.number().min(1000, 'Loan amount must be at least ₹1,000').max(100_000_000, 'Loan amount cannot exceed ₹10 crore'),
  annualRate: z.number().min(0, 'Interest rate cannot be negative').max(50, 'Interest rate cannot exceed 50%'),
  months: z.number().int('Tenure must be a whole number of months').min(1, 'Tenure must be at least 1 month').max(600, 'Tenure cannot exceed 600 months'),
});