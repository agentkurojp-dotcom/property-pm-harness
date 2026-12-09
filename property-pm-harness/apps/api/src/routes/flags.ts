import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";
import { createDb } from "../db";
import { flags, properties, tenancies, tenants, vendors, users } from "../db/schema";
import { eq, and, desc, asc, like, or, sql, count } from "drizzle-orm";
import type { FlagFilters, FlagInsert, FlagUpdate, PaginatedResponse, Flag } from "@property-pm-harness/shared";

export const flagsRoute = new Hono<AppEnv>();

flagsRoute.get("/", async (c) => {
  const db = createDb(c.env);

  const page = parseInt(c.req.query("page") || "1");
  const pageSize = Math.min(parseInt(c.req.query("page_size") || "20"), 100);
  const sortBy = c.req.query("sort_by") || "timestamp";
  const sortOrder = c.req.query("sort_order") || "desc";
  const search = c.req.query("search");
  const status = c.req.query("status");
  const priority = c.req.query("priority");
  const type = c.req.query("type");
  const propertyId = c.req.query("property_id");
  const assigneeId = c.req.query("assignee_id");

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(flags.title, `%${search}%`),
        like(flags.note, `%${search}%`)
      )
    );
  }
  if (status) conditions.push(eq(flags.status, status as any));
  if (priority) conditions.push(eq(flags.priority, priority as any));
  if (type) conditions.push(eq(flags.type, type as any));
  if (propertyId) conditions.push(eq(flags.property_id, propertyId));
  if (assigneeId) conditions.push(eq(flags.assignee_id, assigneeId));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn = (flags[sortBy as keyof typeof flags] || flags.timestamp) as any;

  const [data, totalResult] = await Promise.all([
    db
      .select()
      .from(flags)
      .where(whereClause)
      .orderBy(sortOrder === "asc" ? asc(orderColumn) : desc(orderColumn))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(flags).where(whereClause),
  ]);

  const total = Number(totalResult[0]?.count || 0);

  return c.json<PaginatedResponse<Flag>>({
    data: data as any,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  });
});

flagsRoute.get("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const result = await db
    .select()
    .from(flags)
    .leftJoin(properties, eq(flags.property_id, properties.id))
    .leftJoin(tenants, eq(flags.tenant_id, tenants.id))
    .leftJoin(vendors, eq(flags.vendor_id, vendors.id))
    .leftJoin(users, eq(flags.assignee_id, users.id))
    .where(eq(flags.id, id))
    .limit(1);

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Flag not found" });
  }

  return c.json({ success: true, data: result[0] });
});

flagsRoute.post("/", async (c) => {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!user) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }

  const body = await c.req.json<FlagInsert>();

  const newFlag = {
    ...body,
    id: body.id || crypto.randomUUID(),
    status: body.status || "open",
    priority: body.priority || "normal",
    timestamp: body.timestamp || new Date().toISOString(),
    source: body.source || "portal",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(flags).values(newFlag as any);

  return c.json({ success: true, data: newFlag }, 201);
});

flagsRoute.patch("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");
  const body = await c.req.json<FlagUpdate>();

  const existing = await db.select().from(flags).where(eq(flags.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Flag not found" });
  }

  const updated = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  await db.update(flags).set(updated as any).where(eq(flags.id, id));

  const result = await db.select().from(flags).where(eq(flags.id, id)).limit(1);
  return c.json({ success: true, data: result[0] });
});

flagsRoute.delete("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const existing = await db.select().from(flags).where(eq(flags.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Flag not found" });
  }

  await db.delete(flags).where(eq(flags.id, id));
  return c.json({ success: true, message: "Flag deleted" });
});

flagsRoute.get("/stats/summary", async (c) => {
  const db = createDb(c.env);

  const [byStatus, byPriority, byType, total] = await Promise.all([
    db.select({ status: flags.status, count: count() }).from(flags).groupBy(flags.status),
    db.select({ priority: flags.priority, count: count() }).from(flags).groupBy(flags.priority),
    db.select({ type: flags.type, count: count() }).from(flags).groupBy(flags.type),
    db.select({ count: count() }).from(flags),
  ]);

  return c.json({
    success: true,
    data: {
      total: Number(total[0]?.count || 0),
      by_status: byStatus.reduce((acc, r) => ({ ...acc, [r.status]: Number(r.count) }), {}),
      by_priority: byPriority.reduce((acc, r) => ({ ...acc, [r.priority]: Number(r.count) }), {}),
      by_type: byType.reduce((acc, r) => ({ ...acc, [r.type]: Number(r.count) }), {}),
    },
  });
});
