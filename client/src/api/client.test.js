import { describe, it, expect, vi, afterEach } from 'vitest';
import { calculateEmi, ApiError } from './client.js';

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