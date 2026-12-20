import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';

const post = (body) => request(app).post('/api/emi').send(body);

describe('POST /api/emi', () => {
  it('returns EMI, totals and schedule for valid input', async () => {
    const res = await post({ principal: 100000, annualRate: 10, months: 12 });
    expect(res.status).toBe(200);
    expect(res.body.emi).toBe(8791.59);
    expect(res.body.totalInterest).toBe(5499.06);
    expect(res.body.schedule).toHaveLength(12);
  });

  it('accepts 0% interest', async () => {
    const res = await post({ principal: 120000, annualRate: 0, months: 12 });
    expect(res.status).toBe(200);
    expect(res.body.emi).toBe(10000);
  });

  it('rejects a missing field with a field-level message', async () => {
    const res = await post({ annualRate: 10, months: 12 });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('principal');
  });

  it('rejects numbers sent as strings', async () => {
    const res = await post({ principal: '100000', annualRate: 10, months: 12 });
    expect(res.status).toBe(400);
  });

  it.each([
    ['amount below minimum', { principal: 99, annualRate: 10, months: 12 }, 'principal'],
    ['amount above ₹100 crore', { principal: 1_000_000_001, annualRate: 10, months: 12 }, 'principal'],
    ['rate above 200%', { principal: 100000, annualRate: 201, months: 12 }, 'annualRate'],
    ['fractional months', { principal: 100000, annualRate: 10, months: 6.5 }, 'months'],
    ['tenure over 600 months', { principal: 100000, annualRate: 10, months: 601 }, 'months'],
  ])('rejects %s', async (_label, body, field) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it.each([
    ['the minimums', { principal: 100, annualRate: 0, months: 1 }],
    ['the maximums', { principal: 1_000_000_000, annualRate: 200, months: 600 }],
  ])('accepts %s', async (_label, body) => {
    const res = await post(body);
    expect(res.status).toBe(200);
  });

  it('rejects unknown fields', async () => {
    const res = await post({ principal: 100000, annualRate: 10, months: 12, isAdmin: true });
    expect(res.status).toBe(400);
  });

  it('rejects an empty body', async () => {
    const res = await request(app).post('/api/emi');
    expect(res.status).toBe(400);
  });
});