import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { AppError } from '../../src/utils/AppError.js';

function mockRes() {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  return res;
}

describe('errorHandler', () => {
  it('uses the status and message of an AppError', () => {
    const res = mockRes();
    errorHandler(new AppError('Bad amount', 422), {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json.mock.calls[0][0].error.message).toBe('Bad amount');
  });

  it('turns a ZodError into 400 with field-level details', () => {
    const res = mockRes();
    const result = z.object({ amount: z.number() }).safeParse({ amount: 'abc' });
    errorHandler(result.error, {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].error.details[0].field).toBe('amount');
  });

  it('hides unknown errors behind a generic 500', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    errorHandler(new Error('DB password is hunter2'), {}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].error.message).toBe('Internal server error');
  });
});