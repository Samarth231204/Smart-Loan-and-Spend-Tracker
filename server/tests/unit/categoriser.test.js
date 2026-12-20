import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { categoriseTransactions } from '../../src/services/categoriser.js';

const rows = [
  { date: '2026-01-01', description: 'Swiggy order', amountPaise: -45000 },
  { date: '2026-01-02', description: 'Swiggy order', amountPaise: -30000 },
  { date: '2026-01-03', description: 'Mystery shop XYZ', amountPaise: -9900 },
];

const enableAi = () => {
  vi.stubEnv('AI_CATEGORISATION', 'true');
  vi.stubEnv('OPENROUTER_API_KEY', 'test-key');
};

const llmReply = (content) => ({ ok: true, json: async () => ({ choices: [{ message: { content } }] }) });

describe('categoriseTransactions', () => {
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([
    ['AI is not switched on', { AI_CATEGORISATION: 'false', OPENROUTER_API_KEY: 'test-key' }],
    ['no API key is set', { AI_CATEGORISATION: 'true', OPENROUTER_API_KEY: '' }],
  ])('uses rules only, without calling the API, when %s', async (_label, env) => {
    Object.entries(env).forEach(([key, value]) => vi.stubEnv(key, value));
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { rows: out, stats } = await categoriseTransactions(rows);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(out.map((r) => r.category)).toEqual(['Food', 'Food', 'Other']);
    expect(stats).toEqual({ ai: 0, rules: 3 });
  });

  it('uses the LLM, sending each unique description once', async () => {
    enableAi();
    const fetchMock = vi.fn().mockResolvedValue(llmReply('{"0":"Food","1":"Shopping"}'));
    vi.stubGlobal('fetch', fetchMock);

    const { rows: out, stats } = await categoriseTransactions(rows);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sent = JSON.parse(JSON.parse(fetchMock.mock.calls[0][1].body).messages[1].content);
    expect(sent).toHaveLength(2);
    expect(out.map((r) => r.category)).toEqual(['Food', 'Food', 'Shopping']);
    expect(stats).toEqual({ ai: 3, rules: 0 });
  });

  it('redacts personal data before sending, but maps the answer back to the original row', async () => {
    enableAi();
    const fetchMock = vi.fn().mockResolvedValue(llmReply('{"0":"Food"}'));
    vi.stubGlobal('fetch', fetchMock);

    const upiRow = [{ date: '2026-01-01', description: 'UPI/rahul.s@okaxis/9876543210/Swiggy', amountPaise: -500 }];
    const { rows: out } = await categoriseTransactions(upiRow);
    const body = fetchMock.mock.calls[0][1].body;
    expect(body).not.toContain('rahul.s@okaxis');
    expect(body).not.toContain('9876543210');
    expect(body).toContain('Swiggy');
    expect(out[0]).toMatchObject({ description: 'UPI/rahul.s@okaxis/9876543210/Swiggy', category: 'Food' });
  });

  it('accepts JSON wrapped in markdown fences and any letter case', async () => {
    enableAi();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(llmReply('```json\n{"0":"food","1":"SHOPPING"}\n```')));

    const { rows: out } = await categoriseTransactions(rows);
    expect(out.map((r) => r.category)).toEqual(['Food', 'Food', 'Shopping']);
  });

  it('falls back to rules for a category outside the allowed list', async () => {
    enableAi();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(llmReply('{"0":"Food","1":"Gambling"}')));

    const { rows: out, stats } = await categoriseTransactions(rows);
    expect(out[2].category).toBe('Other');
    expect(stats).toEqual({ ai: 2, rules: 1 });
  });

  it.each([
    ['a network error', () => Promise.reject(new Error('ECONNRESET'))],
    ['an HTTP error', () => Promise.resolve({ ok: false, status: 429 })],
    ['a reply with no JSON', () => Promise.resolve(llmReply('Sorry, I cannot help with that.'))],
  ])('falls back to rules on %s', async (_label, impl) => {
    enableAi();
    vi.stubGlobal('fetch', vi.fn(impl));

    const { rows: out, stats } = await categoriseTransactions(rows);
    expect(out.map((r) => r.category)).toEqual(['Food', 'Food', 'Other']);
    expect(stats).toEqual({ ai: 0, rules: 3 });
  });

  it('splits many unique descriptions into batches of 50', async () => {
    enableAi();
    const fetchMock = vi.fn().mockResolvedValue(llmReply('{}'));
    vi.stubGlobal('fetch', fetchMock);

    const many = Array.from({ length: 120 }, (_, i) => ({ date: '2026-01-01', description: `Shop ${i}`, amountPaise: -100 }));
    await categoriseTransactions(many);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});