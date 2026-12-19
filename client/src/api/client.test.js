import { describe, it, expect, vi, afterEach } from 'vitest';
import { calculateEmi, uploadStatement, getTransactions, getSummary, ApiError } from './client.js';

const response = (status, body) => ({ ok: status < 400, status, json: async () => body });

describe('API client', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('POSTs JSON to /api/emi and returns the body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(200, { emi: 100 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(calculateEmi({ principal: 1000 })).resolves.toEqual({ emi: 100 });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/emi');
    expect(options).toMatchObject({ method: 'POST', body: '{"principal":1000}' });
  });

    it('uploads the file as multipart form data under the "file" field', async () => {
        const fetchMock = vi.fn().mockResolvedValue(response(201, { imported: 1 }));
        vi.stubGlobal('fetch', fetchMock);
        const file = new File(['date,description,amount'], 'statement.csv', { type: 'text/csv' });
    
        await uploadStatement(file);
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/transactions/upload');
        expect(options.body).toBeInstanceOf(FormData);
        expect(options.body.get('file')).toBe(file);
      });
    
      it.each([
        [{ month: '2026-02', page: 2, limit: 20 }, '/api/transactions?month=2026-02&page=2&limit=20'],
        [{ month: '', page: 1, limit: 20 }, '/api/transactions?page=1&limit=20'],
      ])('builds the transactions query string, leaving out empty values', async (params, expectedUrl) => {
        const fetchMock = vi.fn().mockResolvedValue(response(200, {}));
        vi.stubGlobal('fetch', fetchMock);
    
        await getTransactions(params);
        expect(fetchMock.mock.calls[0][0]).toBe(expectedUrl);
      });
    
      it.each([
        ['2026-01', '/api/transactions/summary?month=2026-01'],
        ['', '/api/transactions/summary'],
      ])('requests the summary for month "%s"', async (month, expectedUrl) => {
        const fetchMock = vi.fn().mockResolvedValue(response(200, []));
        vi.stubGlobal('fetch', fetchMock);
    
        await getSummary(month);
        expect(fetchMock.mock.calls[0][0]).toBe(expectedUrl);
  });

  it('turns the server error shape into an ApiError with field details', async () => {
    const details = [{ field: 'months', message: 'Tenure must be at least 1 month' }];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(400, { error: { message: 'Validation failed', details } })));

    const err = await calculateEmi({}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ message: 'Validation failed', status: 400, details });
  });

  it('handles a non-JSON error response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new SyntaxError(); } }));
    await expect(calculateEmi({})).rejects.toMatchObject({ message: 'Request failed (502)', status: 502 });
  });

  it('reports a friendly message when the server is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(calculateEmi({})).rejects.toMatchObject({ message: 'Cannot reach the server. Is it running?', status: 0 });
  });
});