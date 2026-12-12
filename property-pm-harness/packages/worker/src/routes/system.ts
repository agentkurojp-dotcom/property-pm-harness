import { Hono } from "hono";
import type { AppEnv } from "../types";
import { msg } from "../lib/i18n";

export const systemRoute = new Hono<AppEnv>();

/* GET /api/health */
systemRoute.get("/health", async (c) => {
  const row = await c.env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
  return c.json({
    ok: row?.ok === 1,
    lang: c.get("lang") ?? "ja",
    request_id: c.get("requestId") ?? "",
  });
});

/* GET /api/audit-logs */
systemRoute.get("/audit-logs", async (c) => {
  const entityType = c.req.query("entity_type");
  const entityId = c.req.query("entity_id");
  const limit = Math.min(Number(c.req.query("limit") ?? "100") || 100, 200);

  const where: string[] = [];
  const binds: unknown[] = [];

  if (entityType) {
    where.push("entity_type = ?");
    binds.push(entityType);
  }
  if (entityId) {
    where.push("entity_id = ?");
    binds.push(entityId);
  }
  binds.push(limit);

  const sql = `SELECT * FROM audit_logs ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT ?`;
  const res = await c.env.DB.prepare(sql).bind(...binds).all();
  return c.json({ items: res.results });
});

/* GET /api/cache/:key */
systemRoute.get("/cache/:key", async (c) => {
  const key = c.req.param("key");
  const val = await c.env.CACHE_KV.get(key);
  if (val === null) {
    return c.json({ error: msg("NOT_FOUND", c.get("lang")), key }, 404);
  }
  try {
    return c.json({ key, value: JSON.parse(val) });
  } catch {
    return c.json({ key, value: val });
  }
});

/* PUT /api/cache/:key */
systemRoute.put("/cache/:key", async (c) => {
  const key = c.req.param("key");
  const body = await c.req.json<{ value: unknown; ttl?: number }>().catch(() => null);
  if (!body || body.value === undefined) {
    return c.json({ error: msg("VALIDATION_ERROR", c.get("lang")) }, 400);
  }
  const serialized = typeof body.value === "string" ? body.value : JSON.stringify(body.value);
  await c.env.CACHE_KV.put(key, serialized, body.ttl ? { expirationTtl: body.ttl } : undefined);
  return c.json({ ok: true, key, value: body.value });
});