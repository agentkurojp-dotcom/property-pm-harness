import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';
import { systemRoute } from './system';
import type { AppEnv } from '../types';

// D1 / KV モック
// D1: DB.prepare(sql).first() / .all() / .run()
const mockFirstResult = { ok: 1 };
const mockAllResult = { results: [] };
const mockRunResult = { meta: { changes: 1 } };

const mockDB = {
  prepare: vi.fn().mockReturnValue({
    first: vi.fn().mockResolvedValue(mockFirstResult),
    all: vi.fn().mockResolvedValue(mockAllResult),
    run: vi.fn().mockResolvedValue(mockRunResult),
  }),
  batch: vi.fn().mockResolvedValue([]),
};

const mockEnv: AppEnv['Bindings'] = {
  DB: mockDB as any,
  CACHE_KV: {
    get: vi.fn().mockResolvedValue(null),
    put: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue(undefined),
  } as any,
  ASSETS: {} as any,
};

const createApp = () => {
  const app = new Hono<AppEnv>();
  // 全リクエストに言語と request_id を付与（index.ts と同等のミドルウェア）
  app.use('/api/*', async (c, next) => {
    const q = c.req.query('lang');
    const SUPPORTED: readonly string[] = ['ja', 'th', 'en'];
    let lang = 'ja';
    if (q && SUPPORTED.includes(q)) {
      lang = q as 'ja' | 'th' | 'en';
    } else {
      const accept = (c.req.header('Accept-Language') ?? '').toLowerCase();
      if (accept.startsWith('th') || accept.includes('th,') || accept.includes('th-')) lang = 'th';
      else if (accept.startsWith('en') || accept.includes('en,') || accept.includes('en-')) lang = 'en';
      else lang = 'ja';
    }
    c.set('lang', lang);
    c.set('requestId', `req_${crypto.randomUUID().slice(0, 8)}`);
    await next();
    c.header('Content-Language', lang);
    c.header('X-Request-Id', c.get('requestId'));
  });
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
    const res = await app.request(req, {}, mockEnv);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; lang: string; request_id: string };
    expect(json.ok).toBe(true);
    expect(json.lang).toBe('ja');
    expect(typeof json.request_id).toBe('string');
  });

  it('defaults to ja when no Accept-Language', async () => {
    const req = new Request('http://localhost/api/health');
    const res = await app.request(req, {}, mockEnv);
    const json = (await res.json()) as { lang: string };
    expect(json.lang).toBe('ja');
  });
});