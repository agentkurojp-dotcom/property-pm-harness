import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";
import { createDb } from "../db";
import { tenants, tenancies, properties } from "../db/schema";
import { eq, and, desc, asc, like, or, sql, count } from "drizzle-orm";
import type { TenantFilters, TenantInsert, TenantUpdate, PaginatedResponse, Tenant } from "@property-pm-harness/shared";

export const tenantsRoute = new Hono<AppEnv>();

tenantsRoute.get("/", async (c) => {
  const db = createDb(c.env);

  const page = parseInt(c.req.query("page") || "1");
  const pageSize = Math.min(parseInt(c.req.query("page_size") || "20"), 100);
  const sortBy = c.req.query("sort_by") || "created_at";
  const sortOrder = c.req.query("sort_order") || "desc";
  const search = c.req.query("search");
  const moveStatus = c.req.query("move_status");
  const propertyId = c.req.query("property_id");

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(tenants.name, `%${search}%`),
        like(tenants.phone, `%${search}%`),
        like(tenants.line_id, `%${search}%`)
      )
    );
  }
  if (moveStatus) conditions.push(eq(tenants.move_status, moveStatus as any));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn = (tenants[sortBy as keyof typeof tenants] || tenants.created_at) as any;

  const [data, totalResult] = await Promise.all([
    db
      .select()
      .from(tenants)
      .where(whereClause)
      .orderBy(sortOrder === "asc" ? asc(orderColumn) : desc(orderColumn))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(tenants).where(whereClause),
  ]);

  const total = Number(totalResult[0]?.count || 0);

  return c.json<PaginatedResponse<Tenant>>({
    data: data as any,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  });
});

tenantsRoute.get("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const result = await db
    .select()
    .from(tenants)
    .leftJoin(tenancies, eq(tenancies.tenant_id, tenants.id))
    .leftJoin(properties, eq(tenancies.property_id, properties.id))
    .where(eq(tenants.id, id));

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Tenant not found" });
  }

  return c.json({ success: true, data: result[0] });
});

tenantsRoute.post("/", async (c) => {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!user) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }

  const body = await c.req.json<TenantInsert>();

  const newTenant = {
    ...body,
    id: body.id || crypto.randomUUID(),
    type: body.type || "individual",
    nationality: body.nationality || "日本",
    language: body.language || "ja",
    move_status: body.move_status || "current",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(tenants).values(newTenant as any);

  return c.json({ success: true, data: newTenant }, 201);
});

tenantsRoute.patch("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");
  const body = await c.req.json<TenantUpdate>();

  const existing = await db.select().from(tenants).where(eq(tenants.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Tenant not found" });
  }

  const updated = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  await db.update(tenants).set(updated as any).where(eq(tenants.id, id));

  const result = await db.select().from(tenants).where(eq(tenants.id, id)).limit(1);
  return c.json({ success: true, data: result[0] });
});

tenantsRoute.delete("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const existing = await db.select().from(tenants).where(eq(tenants.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Tenant not found" });
  }

  await db.delete(tenants).where(eq(tenants.id, id));
  return c.json({ success: true, message: "Tenant deleted" });
});

tenantsRoute.get("/stats/summary", async (c) => {
  const db = createDb(c.env);

  const [total, byMoveStatus] = await Promise.all([
    db.select({ count: count() }).from(tenants),
    db.select({ move_status: tenants.move_status, count: count() }).from(tenants).groupBy(tenants.move_status),
  ]);

  return c.json({
    success: true,
    data: {
      total: Number(total[0]?.count || 0),
      by_move_status: byMoveStatus.reduce((acc, r) => ({ ...acc, [r.move_status]: Number(r.count) }), {}),
    },
  });
});
