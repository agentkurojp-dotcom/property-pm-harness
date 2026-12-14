import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";
import { createDb } from "../db";
import { vendors } from "../db/schema";
import { eq, and, desc, asc, like, or, sql, count } from "drizzle-orm";
import type { VendorFilters, VendorInsert, VendorUpdate, PaginatedResponse, Vendor } from "@property-pm-harness/shared";

export const vendorsRoute = new Hono<AppEnv>();

vendorsRoute.get("/", async (c) => {
  const db = createDb(c.env);

  const page = parseInt(c.req.query("page") || "1");
  const pageSize = Math.min(parseInt(c.req.query("page_size") || "20"), 100);
  const sortBy = c.req.query("sort_by") || "created_at";
  const sortOrder = c.req.query("sort_order") || "desc";
  const search = c.req.query("search");
  const trade = c.req.query("trade");
  const area = c.req.query("area");
  const assignedCondo = c.req.query("assigned_condo");

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(vendors.name, `%${search}%`),
        like(vendors.trade, `%${search}%`),
        like(vendors.phone, `%${search}%`)
      )
    );
  }
  if (trade) conditions.push(eq(vendors.trade, trade));
  if (area) conditions.push(eq(vendors.area, area));
  if (assignedCondo) conditions.push(eq(vendors.assigned_condo, assignedCondo));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn = (vendors[sortBy as keyof typeof vendors] || vendors.created_at) as any;

  const [data, totalResult] = await Promise.all([
    db
      .select()
      .from(vendors)
      .where(whereClause)
      .orderBy(sortOrder === "asc" ? asc(orderColumn) : desc(orderColumn))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(vendors).where(whereClause),
  ]);

  const total = Number(totalResult[0]?.count || 0);

  return c.json<PaginatedResponse<Vendor>>({
    data: data as any,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  });
});

vendorsRoute.get("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const result = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Vendor not found" });
  }

  return c.json({ success: true, data: result[0] });
});

vendorsRoute.post("/", async (c) => {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!user) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }

  const body = await c.req.json<VendorInsert>();

  const newVendor = {
    ...body,
    id: body.id || crypto.randomUUID(),
    rating: body.rating || 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(vendors).values(newVendor as any);

  return c.json({ success: true, data: newVendor }, 201);
});

vendorsRoute.patch("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");
  const body = await c.req.json<VendorUpdate>();

  const existing = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Vendor not found" });
  }

  const updated = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  await db.update(vendors).set(updated as any).where(eq(vendors.id, id));

  const result = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);
  return c.json({ success: true, data: result[0] });
});

vendorsRoute.delete("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const existing = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Vendor not found" });
  }

  await db.delete(vendors).where(eq(vendors.id, id));
  return c.json({ success: true, message: "Vendor deleted" });
});

vendorsRoute.get("/stats/summary", async (c) => {
  const db = createDb(c.env);

  const [byTrade, total, avgRating] = await Promise.all([
    db.select({ trade: vendors.trade, count: count() }).from(vendors).groupBy(vendors.trade),
    db.select({ count: count() }).from(vendors),
    db.select({ avg: sql`avg(${vendors.rating})` }).from(vendors),
  ]);

  return c.json({
    success: true,
    data: {
      total: Number(total[0]?.count || 0),
      avg_rating: Number(avgRating[0]?.avg || 0),
      by_trade: byTrade.reduce((acc, r) => ({ ...acc, [r.trade]: Number(r.count) }), {}),
    },
  });
});
