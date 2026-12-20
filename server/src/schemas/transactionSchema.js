import { z } from 'zod';

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format');

export const listQuerySchema = z.strictObject({
  month: month.optional(),
  page: z.coerce.number().int('Page must be a whole number').min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().int('Limit must be a whole number').min(1, 'Limit must be at least 1').max(100, 'Limit cannot exceed 100').default(20),
});

export const summaryQuerySchema = z.strictObject({
  month: month.optional(),
});

//Query values schema validation