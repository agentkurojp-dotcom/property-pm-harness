import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../lib/env";
import { createDb } from "../db";
import { slips, tenancies, tenants, properties } from "../db/schema";
import { eq, and, desc, asc, like, or, sql, count, gte, lte } from "drizzle-orm";
import type { SlipFilters, SlipInsert, SlipUpdate, PaginatedResponse, Slip } from "@property-pm-harness/shared";

export const slipsRoute = new Hono<AppEnv>();

slipsRoute.get("/", async (c) => {
  const db = createDb(c.env);

  const page = parseInt(c.req.query("page") || "1");
  const pageSize = Math.min(parseInt(c.req.query("page_size") || "20"), 100);
  const sortBy = c.req.query("sort_by") || "billing_month";
  const sortOrder = c.req.query("sort_order") || "desc";
  const search = c.req.query("search");
  const status = c.req.query("status");
  const tenantId = c.req.query("tenant_id");
  const propertyId = c.req.query("property_id");
  const billingMonth = c.req.query("billing_month");

  const conditions = [];

  if (search) {
    conditions.push(
      or(
        like(slips.ref_code, `%${search}%`),
        like(slips.payer_name, `%${search}%`),
        like(slips.slip_verification, `%${search}%`)
      )
    );
  }
  if (status) conditions.push(eq(slips.status, status as any));
  if (tenantId) conditions.push(eq(slips.tenant_id, tenantId));
  if (propertyId) conditions.push(eq(slips.property_id, propertyId));
  if (billingMonth) conditions.push(eq(slips.billing_month, billingMonth));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn = (slips[sortBy as keyof typeof slips] || slips.billing_month) as any;

  const [data, totalResult] = await Promise.all([
    db
      .select()
      .from(slips)
      .where(whereClause)
      .orderBy(sortOrder === "asc" ? asc(orderColumn) : desc(orderColumn))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: count() }).from(slips).where(whereClause),
  ]);

  const total = Number(totalResult[0]?.count || 0);

  return c.json<PaginatedResponse<Slip>>({
    data: data as any,
    total,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(total / pageSize),
  });
});

slipsRoute.get("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const result = await db
    .select()
    .from(slips)
    .leftJoin(tenants, eq(slips.tenant_id, tenants.id))
    .leftJoin(properties, eq(slips.property_id, properties.id))
    .where(eq(slips.id, id))
    .limit(1);

  if (result.length === 0) {
    throw new HTTPException(404, { message: "Slip not found" });
  }

  return c.json({ success: true, data: result[0] });
});

slipsRoute.post("/", async (c) => {
  const db = createDb(c.env);
  const user = c.get("user");

  if (!user) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }

  const body = await c.req.json<SlipInsert>();

  const newSlip = {
    ...body,
    id: body.id || crypto.randomUUID(),
    paid_amount: body.paid_amount || 0,
    status: body.status || "pending",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  await db.insert(slips).values(newSlip as any);

  return c.json({ success: true, data: newSlip }, 201);
});

slipsRoute.patch("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");
  const body = await c.req.json<SlipUpdate>();

  const existing = await db.select().from(slips).where(eq(slips.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Slip not found" });
  }

  const updated = {
    ...body,
    updated_at: new Date().toISOString(),
  };

  await db.update(slips).set(updated as any).where(eq(slips.id, id));

  const result = await db.select().from(slips).where(eq(slips.id, id)).limit(1);
  return c.json({ success: true, data: result[0] });
});

slipsRoute.delete("/:id", async (c) => {
  const db = createDb(c.env);
  const id = c.req.param("id");

  const existing = await db.select().from(slips).where(eq(slips.id, id)).limit(1);
  if (existing.length === 0) {
    throw new HTTPException(404, { message: "Slip not found" });
  }

  await db.delete(slips).where(eq(slips.id, id));
  return c.json({ success: true, message: "Slip deleted" });
});

slipsRoute.get("/stats/summary", async (c) => {
  const db = createDb(c.env);

  const [byStatus, total, totalExpected, totalPaid] = await Promise.all([
    db.select({ status: slips.status, count: count() }).from(slips).groupBy(slips.status),
    db.select({ count: count() }).from(slips),
    db.select({ total: sql`sum(${slips.expected_amount})` }).from(slips),
    db.select({ total: sql`sum(${slips.paid_amount})` }).from(slips),
  ]);

  return c.json({
    success: true,
    data: {
      total: Number(total[0]?.count || 0),
      total_expected: Number(totalExpected[0]?.total || 0),
      total_paid: Number(totalPaid[0]?.total || 0),
      by_status: byStatus.reduce((acc, r) => ({ ...acc, [r.status]: Number(r.count) }), {}),
    },
  });
});
