import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";
import { createDb } from "../db";
import { properties, owners, tenancies } from "../db/schema";
import { eq, and, desc, asc, like, or, sql, count } from "drizzle-orm";
import type { PropertyFilters, PropertyInsert, PropertyUpdate, PaginatedResponse, Property } from "@property-pm-harness/shared";

export const propertiesRoute = new Hono<AppEnv>();

propertiesRoute.get("/", async (c) => {
  const db = createDb(c.env);

  const page = parseInt(c.req.query("page") || "1");
  const pageSize = Math.min(parseInt(c.req.query("page_size") || "20"), 100);
  const sortBy = c.req.query("sort_by") || "created_at";
  const sortOrder = c.req.query("sort_order") || "desc";
  const search = c.req.query("search");
  const status = c.req.query("status");
  const area = c.req.query("area");
  const ownerId = c.req.query("owner_id");
  const minRent = c.req.query("min_rent");
  const maxRent = c.req.query("max_rent");

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(properties.name, `%${search}%`),
        like(properties.address, `%${search}%`),
        like(properties.short_name, `%${search}%`)
      )
    );
  }
  if (status) conditions.push(eq(properties.status, status as any));
  if (area) conditions.push(eq(properties.area, area));
  if (ownerId) conditions.push(eq(properties.owner_id, ownerId));
  if (minRent) conditions.push(sql`${properties.rent_sum} >= ${parseFloat(minRent)}`);
  if (maxRent) conditions.push(sql`${properties.rent_sum} <= ${parseFloat(maxRent)}`);

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn = (properties[sortBy as keyof typeof properties] || properties.created_at) as any;

  const [data, totalResult] = await Promise.all([
    db
      .select()
      .from(properties)
      .where(whereClause)
      .orderBy(sortOrder === "asc" ? asc(orderColumn) : desc(orderColumn))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(properties).where(whereClause),
  ]);

  const total = Number(totalResult[0]?.count || 0);

  return c.json<PaginatedResponse<Property>>({
    data: data as any,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  });
});

propertiesRoute.get("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const result = await db
    .select()
    .from(properties)
    .leftJoin(owners, eq(properties.owner_id, owners.id))
    .leftJoin(tenancies, eq(tenancies.property_id, properties.id))
    .where(eq(properties.id, id))
    .limit(1);

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Property not found" });
  }

  return c.json({ success: true, data: result[0] });
});

propertiesRoute.post("/", async (c) => {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!user) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }

  const body = await c.req.json<PropertyInsert>();

  const newProperty = {
    ...body,
    id: body.id || crypto.randomUUID(),
    rooms: body.rooms || 1,
    status: body.status || "active",
    rent_sum: body.rent_sum || 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(properties).values(newProperty as any);

  return c.json({ success: true, data: newProperty }, 201);
});

propertiesRoute.patch("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");
  const body = await c.req.json<PropertyUpdate>();

  const existing = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Property not found" });
  }

  const updated = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  await db.update(properties).set(updated as any).where(eq(properties.id, id));

  const result = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  return c.json({ success: true, data: result[0] });
});

propertiesRoute.delete("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const existing = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Property not found" });
  }

  await db.delete(properties).where(eq(properties.id, id));
  return c.json({ success: true, message: "Property deleted" });
});

propertiesRoute.get("/stats/summary", async (c) => {
  const db = createDb(c.env);

  const [byStatus, total, totalRent] = await Promise.all([
    db.select({ status: properties.status, count: count() }).from(properties).groupBy(properties.status),
    db.select({ count: count() }).from(properties),
    db.select({ total: sql`sum(${properties.rent_sum})` }).from(properties),
  ]);

  return c.json({
    success: true,
    data: {
      total: Number(total[0]?.count || 0),
      total_monthly_rent: Number(totalRent[0]?.total || 0),
      by_status: byStatus.reduce((acc, r) => ({ ...acc, [r.status]: Number(r.count) }), {}),
    },
  });
});
