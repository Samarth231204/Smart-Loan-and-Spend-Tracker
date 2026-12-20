import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { db } from '../../src/db/index.js';

const CSV = `date,description,amount
2026-01-05,Swiggy order,-450.50
2026-01-06,Zomato dinner,-249.75
2026-01-07,House rent,-15000
2026-01-31,Salary credit,50000
2026-02-02,Uber ride,-320
2026-02-03,Amazon purchase,-1999
2026-02-04,Swiggy order,-100.25
`;

const get = (path) => request(app).get(path);

describe('Transaction queries', () => {
  beforeEach(async () => {
    vi.stubEnv('AI_CATEGORISATION', 'false'); 
    db.exec('DELETE FROM transactions');
    await request(app).post('/api/transactions/upload').attach('file', Buffer.from(CSV), 'statement.csv');
  });

  describe('GET /api/transactions', () => {
    it('returns the first page with defaults (page 1, limit 20), newest first', async () => {
      const res = await get('/api/transactions');
      expect(res.status).toBe(200);
      expect(res.body.pagination).toEqual({ page: 1, limit: 20, total: 7, totalPages: 1 });
      expect(res.body.data[0]).toMatchObject({ date: '2026-02-04', description: 'Swiggy order' });
    });

    it('paginates with page and limit', async () => {
      const res = await get('/api/transactions?page=2&limit=3');
      expect(res.body.pagination).toEqual({ page: 2, limit: 3, total: 7, totalPages: 3 });
      expect(res.body.data.map((t) => t.date)).toEqual(['2026-01-31', '2026-01-07', '2026-01-06']);
    });

    it('returns an empty page (not an error) past the last page', async () => {
      const res = await get('/api/transactions?page=9&limit=3');
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.pagination.total).toBe(7);
    });

    it('filters by month', async () => {
      const res = await get('/api/transactions?month=2026-02');
      expect(res.body.pagination.total).toBe(3);
      expect(res.body.data.every((t) => t.date.startsWith('2026-02'))).toBe(true);
    });

    it.each([
      ['page=0', 'page'],
      ['page=1.5', 'page'],
      ['page=abc', 'page'],
      ['limit=101', 'limit'],
      ['month=2026-13', 'month'],
      ['month=Jan', 'month'],
    ])('rejects %s with 400', async (query, field) => {
      const res = await get(`/api/transactions?${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe(field);
    });

    it('rejects unknown query parameters', async () => {
      const res = await get('/api/transactions?sort=amount');
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/transactions/summary', () => {
    it('totals spend per month and category, excluding income', async () => {
      const res = await get('/api/transactions/summary');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        {
          month: '2026-02',
          total: 2419.25,
          categories: [
            { category: 'Shopping', amount: 1999, count: 1 },
            { category: 'Travel', amount: 320, count: 1 },
            { category: 'Food', amount: 100.25, count: 1 },
          ],
        },
        {
          month: '2026-01',
          total: 15700.25,
          categories: [
            { category: 'Rent', amount: 15000, count: 1 },
            { category: 'Food', amount: 700.25, count: 2 },
          ],
        },
      ]);
    });

    it('filters to a single month', async () => {
      const res = await get('/api/transactions/summary?month=2026-01');
      expect(res.body).toHaveLength(1);
      expect(res.body[0].month).toBe('2026-01');
    });

    it('returns an empty list for a month with no spend', async () => {
      const res = await get('/api/transactions/summary?month=2025-12');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('rejects an invalid month with 400', async () => {
      const res = await get('/api/transactions/summary?month=2026-1');
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].field).toBe('month');
    });
  });
});