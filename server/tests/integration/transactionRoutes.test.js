import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { db } from '../../src/db/index.js';

const CSV = 'date,description,amount\n2026-01-05,Swiggy order,-450.50\n2026-01-06,Rent,-15000\nbad-date,Oops,-1\n';
const upload = (content, filename = 'statement.csv') =>
  request(app).post('/api/transactions/upload').attach('file', Buffer.from(content), filename);

describe('Transactions API', () => {
  beforeEach(() => {
        vi.stubEnv('AI_CATEGORISATION', 'false'); 
        db.exec('DELETE FROM transactions');
   });

  it('imports valid rows, reports invalid ones, and lists them', async () => {
    const res = await upload(CSV);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ imported: 2, duplicates: 0, categorisedBy: { ai: 0, rules: 2 } });
    expect(res.body.invalid).toEqual([{ line: 4, reason: expect.any(String) }]);

    const list = await request(app).get('/api/transactions');
    expect(list.body.data).toHaveLength(2);
    expect(list.body.data[0]).toMatchObject({ date: '2026-01-06', description: 'Rent', amount: -15000, category: 'Rent' });
    });

  it('does not store the same transaction twice across uploads', async () => {
    await upload(CSV);
    const res = await upload(CSV);
    expect(res.body).toMatchObject({ imported: 0, duplicates: 2 });
    expect((await request(app).get('/api/transactions')).body.pagination.total).toBe(2);
  });

  it('treats descriptions that differ only in case as the same transaction across uploads', async () => {
    await upload('date,description,amount\n2026-01-05,Swiggy Order,-100\n');
    const res = await upload('date,description,amount\n2026-01-05,SWIGGY ORDER,-100\n');
    expect(res.body).toMatchObject({ imported: 0, duplicates: 1 });
  });

  it('rejects a CSV with no transaction rows', async () => {
    const res = await upload('date,description,amount\n');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/no transaction rows/);
  });

  it('rejects a non-CSV file', async () => {
    const res = await upload('hello', 'notes.txt');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/Only .csv/);
  });

  it('rejects a request with no file', async () => {
    const res = await request(app).post('/api/transactions/upload');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/No file uploaded/);
  });

  it('rejects files over 1 MB with 413', async () => {
    const res = await upload('x'.repeat(1024 * 1024 + 1));
    expect(res.status).toBe(413);
  });

  it('imports a 1,000-row statement in one request', async () => {
    const rows = Array.from({ length: 1000 }, (_, i) => `2026-01-${String((i % 28) + 1).padStart(2, '0')},Purchase ${i},-${i + 1}`);
    const res = await upload(['date,description,amount', ...rows].join('\n'));
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ imported: 1000, duplicates: 0, invalid: [] });
  });
});