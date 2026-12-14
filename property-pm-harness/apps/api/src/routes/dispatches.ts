import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";
import { createDb } from "../db";
import { dispatches, flags, vendors } from "../db/schema";
import { eq, and, desc, asc, like, or, sql, count } from "drizzle-orm";
import type { DispatchFilters, DispatchInsert, DispatchUpdate, PaginatedResponse, Dispatch } from "@property-pm-harness/shared";

export const dispatchesRoute = new Hono<AppEnv>();

dispatchesRoute.get("/", async (c) => {
  const db = createDb(c.env);

  const page = parseInt(c.req.query("page") || "1");
  const pageSize = Math.min(parseInt(c.req.query("page_size") || "20"), 100);
  const sortBy = c.req.query("sort_by") || "timestamp";
  const sortOrder = c.req.query("sort_order") || "desc";
  const search = c.req.query("search");
  const status = c.req.query("status");
  const flagId = c.req.query("flag_id");
  const vendorId = c.req.query("vendor_id");

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(dispatches.id, `%${search}%`)
      )
    );
  }
  if (status) conditions.push(eq(dispatches.status, status as any));
  if (flagId) conditions.push(eq(dispatches.flag_id, flagId));
  if (vendorId) conditions.push(eq(dispatches.vendor_id, vendorId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn = (dispatches[sortBy as keyof typeof dispatches] || dispatches.timestamp) as any;

  const [data, totalResult] = await Promise.all([
    db
      .select()
      .from(dispatches)
      .where(whereClause)
      .orderBy(sortOrder === "asc" ? asc(orderColumn) : desc(orderColumn))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(dispatches).where(whereClause),
  ]);

  const total = Number(totalResult[0]?.count || 0);

  return c.json<PaginatedResponse<Dispatch>>({
    data: data as any,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  });
});

dispatchesRoute.get("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const result = await db
    .select()
    .from(dispatches)
    .leftJoin(flags, eq(dispatches.flag_id, flags.id))
    .leftJoin(vendors, eq(dispatches.vendor_id, vendors.id))
    .where(eq(dispatches.id, id))
    .limit(1);

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Dispatch not found" });
  }

  return c.json({ success: true, data: result[0] });
});

dispatchesRoute.post("/", async (c) => {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!user) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }

  const body = await c.req.json<DispatchInsert>();

  const newDispatch = {
    ...body,
    id: body.id || crypto.randomUUID(),
    status: body.status || "pending",
    timestamp: body.timestamp || new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(dispatches).values(newDispatch as any);

  // Update flag status if linked
  if (body.flag_id) {
    await db.update(flags).set({ status: "in_progress", updated_at: new Date().toISOString() } as any).where(eq(flags.id, body.flag_id));
  }

  return c.json({ success: true, data: newDispatch }, 201);
});

dispatchesRoute.patch("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");
  const body = await c.req.json<DispatchUpdate>();

  const existing = await db.select().from(dispatches).where(eq(dispatches.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Dispatch not found" });
  }

  const updated = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  await db.update(dispatches).set(updated as any).where(eq(dispatches.id, id));

  // Update flag status if completed
  if (body.status === "completed" && existing[0].flag_id) {
    await db.update(flags).set({ status: "resolved", updated_at: new Date().toISOString() } as any).where(eq(flags.id, existing[0].flag_id));
  }

  const result = await db.select().from(dispatches).where(eq(dispatches.id, id)).limit(1);
  return c.json({ success: true, data: result[0] });
});

dispatchesRoute.delete("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const existing = await db.select().from(dispatches).where(eq(dispatches.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Dispatch not found" });
  }

  await db.delete(dispatches).where(eq(dispatches.id, id));
  return c.json({ success: true, message: "Dispatch deleted" });
});

dispatchesRoute.get("/stats/summary", async (c) => {
  const db = createDb(c.env);

  const [byStatus, total, totalQuotes] = await Promise.all([
    db.select({ status: dispatches.status, count: count() }).from(dispatches).groupBy(dispatches.status),
    db.select({ count: count() }).from(dispatches),
    db.select({ total: sql`sum(${dispatches.quote})` }).from(dispatches),
  ]);

  return c.json({
    success: true,
    data: {
      total: Number(total[0]?.count || 0),
      total_quotes: Number(totalQuotes[0]?.total || 0),
      by_status: byStatus.reduce((acc, r) => ({ ...acc, [r.status]: Number(r.count) }), {}),
    },
  });
});
