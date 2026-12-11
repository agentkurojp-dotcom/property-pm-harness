import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { systemRoute } from './system';
import type { AppEnv } from './types';

// D1 / KV モック
const mockDB = {
  prepare: vi.fn(() => ({
    bind: vi.fn(() => ({
      first: vi.fn().mockResolvedValue({ ok: 1 }),
      all: vi.fn().mockResolvedValue({ results: [] }),
      run: vi.fn().mockResolvedValue({ meta: { changes: 1 } }),
    })),
  })),
  batch: vi.fn().mockResolvedValue([]),
};

const mockKV = {
  get: vi.fn().mockResolvedValue(null),
  put: vi.fn().mockResolvedValue(undefined),
  delete: vi.fn().mockResolvedValue(undefined),
};

const createApp = () => {
  const app = new Hono<AppEnv>();
  app.route('/api', systemRoute);
  return app;
};

describe('GET /api/health', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    vi.clearAllMocks();
    app = createApp();
  });

  it('returns ok:true with lang and request_id', async () => {
    const req = new Request('http://localhost/api/health', {
      headers: { 'Accept-Language': 'ja' },
    });
    const res = await app.request(req, { env: { DB: mockDB, CACHE_KV: mockKV, ASSETS: {} } as any });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.lang).toBe('ja');
    expect(typeof json.request_id).toBe('string');
  });

  it('defaults to ja when no Accept-Language', async () => {
    const req = new Request('http://localhost/api/health');
    const res = await app.request(req, { env: { DB: mockDB, CACHE_KV: mockKV, ASSETS: {} } as any });
    const json = await res.json();
    expect(json.lang).toBe('ja');
  });
});