import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createDb } from "../db";
import { auditLogs } from "../db/schema/audit_logs";
import { eq, desc, and, count, sql } from "drizzle-orm";
import type { AppEnv } from "../lib/env";
import { requireOwnerOrAdmin, getCurrentUser } from "../middleware/auth";

const app = new Hono<AppEnv>();

const createApprovalSchema = z.object({
  resourceType: z.string(),
  resourceId: z.string(),
  requestedAction: z.string(),
  requiredRole: z.enum(["owner", "manager", "admin"]),
  payload: z.record(z.unknown()),
  reason: z.string().optional(),
});

const approveSchema = z.object({
  approved: z.boolean(),
  comment: z.string().optional(),
});

// Helper to filter by JSON metadata type
const approvalRequestFilter = sql`json_extract(${auditLogs.metadata}, '$.type') = 'approval_request'`;
const approvalDecisionFilter = sql`json_extract(${auditLogs.metadata}, '$.type') = 'approval_decision'`;

// POST /api/owner-approvals - Request approval
app.post("/", requireOwnerOrAdmin, zValidator("json", createApprovalSchema), async (c) => {
  const user = getCurrentUser(c);
  const data = c.req.valid("json");
  const db = createDb(c.env);

  const [approval] = await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    userId: user.id,
    action: "approval_requested",
    resourceType: data.resourceType,
    resourceId: data.resourceId,
    oldValues: null,
    newValues: {
      requestedAction: data.requestedAction,
      requiredRole: data.requiredRole,
      payload: data.payload,
      reason: data.reason,
      status: "pending",
      requestedBy: user.id,
    },
    metadata: { type: "approval_request" },
    ipAddress: null,
    userAgent: null,
    correlationId: null,
  } as any).returning();

  return c.json({ success: true, data: approval }, 201);
});

// GET /api/owner-approvals - List approval requests
app.get("/", requireOwnerOrAdmin, async (c) => {
  const user = getCurrentUser(c);
  const status = c.req.query("status");
  const resourceType = c.req.query("resourceType");
  const limit = parseInt(c.req.query("limit") || "50");
  const offset = parseInt(c.req.query("offset") || "0");
  const db = createDb(c.env);

  const conditions = [approvalRequestFilter];
  if (resourceType) conditions.push(eq(auditLogs.resourceType, resourceType));

  const approvals = await db.select()
    .from(auditLogs)
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset(offset);

  return c.json({ success: true, data: approvals });
});

// GET /api/owner-approvals/:id - Get approval request
app.get("/:id", requireOwnerOrAdmin, async (c) => {
  const id = c.req.param("id");
  const db = createDb(c.env);

  const [approval] = await db.select()
    .from(auditLogs)
    .where(and(eq(auditLogs.id, id), approvalRequestFilter))
    .limit(1);

  if (!approval) {
    throw new HTTPException(404, { message: "Approval request not found" });
  }

  return c.json({ success: true, data: approval });
});

// POST /api/owner-approvals/:id/decide - Approve or reject
app.post("/:id/decide", requireOwnerOrAdmin, zValidator("json", approveSchema), async (c) => {
  const user = getCurrentUser(c);
  const id = c.req.param("id");
  const { approved, comment } = c.req.valid("json");
  const db = createDb(c.env);

  const [existing] = await db.select()
    .from(auditLogs)
    .where(and(eq(auditLogs.id, id), approvalRequestFilter))
    .limit(1);

  if (!existing) {
    throw new HTTPException(404, { message: "Approval request not found" });
  }

  const baseValues = (existing.newValues || {}) as Record<string, any>;
  const newValues = {
    ...baseValues,
    status: approved ? "approved" : "rejected",
    decidedBy: user.id,
    decidedAt: new Date().toISOString(),
    comment,
  };

  const [updated] = await db.update(auditLogs)
    .set({ newValues } as any)
    .where(eq(auditLogs.id, id))
    .returning();

  // Log the decision
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    userId: user.id,
    action: approved ? "approval_granted" : "approval_rejected",
    resourceType: existing.resourceType,
    resourceId: existing.resourceId,
    oldValues: existing.newValues,
    newValues,
    metadata: { type: "approval_decision", approvalId: id },
    ipAddress: null,
    userAgent: null,
    correlationId: null,
  } as any);

  return c.json({ success: true, data: updated });
});

export default app;
