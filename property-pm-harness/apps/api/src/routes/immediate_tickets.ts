import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createDb } from "../db";
import { equipmentFlags } from "../db/schema/equipment_flags";
import { dispatches } from "../db/schema/dispatches";
import { eq, inArray, and, desc } from "drizzle-orm";
import type { AppEnv } from "../lib/env";
import { requireOwnerOrAdmin, getCurrentUser } from "../middleware/auth";

// Type that includes all equipment_flags columns (required + optional)
type FullEquipmentFlagInsert = typeof equipmentFlags.$inferInsert & {
  unitId?: string | null;
  equipmentType: "hvac" | "plumbing" | "electrical" | "appliance" | "structural" | "other";
  equipmentName: string;
  issueDescription: string;
  severity: "low" | "medium" | "high" | "critical";
  status: "reported" | "triaged" | "vendor_assigned" | "in_progress" | "completed" | "closed";
  vendorId?: string | null;
  photos?: string[];
  aiAnalysis?: string | null;
  dispatchId?: string | null;
  estimatedCost?: number | null;
  actualCost?: number | null;
  completedAt?: string | null;
};

// Type that includes all dispatches columns
type FullDispatchInsert = typeof dispatches.$inferInsert & {
  flag_id: string;
  vendor_id: string;
  status: "pending" | "dispatched" | "en_route" | "on_site" | "in_progress" | "completed" | "cancelled" | "quote_submitted" | "quote_approved" | "quote_rejected";
  timestamp: string;
};

const app = new Hono<AppEnv>();

const createImmediateTicketSchema = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  equipmentType: z.enum(["hvac", "plumbing", "electrical", "appliance", "structural", "other"]),
  equipmentName: z.string().min(1).max(200),
  issueDescription: z.string().min(1).max(5000),
  severity: z.enum(["low", "medium", "high", "critical"]).default("high"),
  vendorId: z.string().uuid(),
  photos: z.array(z.string().url()).optional(),
});

// POST /api/immediate-tickets - Create immediate ticket (flag + dispatch atomically)
app.post("/", requireOwnerOrAdmin, zValidator("json", createImmediateTicketSchema), async (c) => {
  const user = getCurrentUser(c);
  const data = c.req.valid("json");
  const db = createDb(c.env);

  const flagId = crypto.randomUUID();
  const dispatchId = crypto.randomUUID();

  // Create flag with dispatchId set from the start
  const flagData: FullEquipmentFlagInsert = {
    id: flagId,
    propertyId: data.propertyId,
    unitId: data.unitId ?? null,
    equipmentType: data.equipmentType,
    equipmentName: data.equipmentName,
    issueDescription: data.issueDescription,
    severity: data.severity,
    status: "vendor_assigned",
    vendorId: data.vendorId,
    photos: data.photos || [],
    reportedBy: user.id,
    aiAnalysis: `Immediate ticket: ${data.equipmentType} - ${data.severity}`,
    dispatchId: dispatchId,
    estimatedCost: null,
    actualCost: null,
    completedAt: null,
  };

  await db.insert(equipmentFlags).values(flagData);

  // Create dispatch
  const dispatchData: FullDispatchInsert = {
    id: dispatchId,
    flag_id: flagId,
    vendor_id: data.vendorId,
    status: "dispatched",
    timestamp: new Date().toISOString(),
  };

  await db.insert(dispatches).values(dispatchData);

  // Fetch the created records
  const [flag] = await db.select().from(equipmentFlags).where(eq(equipmentFlags.id, flagId)).limit(1);
  const [dispatch] = await db.select().from(dispatches).where(eq(dispatches.id, dispatchId)).limit(1);

  return c.json({ success: true, data: { flag, dispatch } }, 201);
});

// GET /api/immediate-tickets - List immediate tickets
app.get("/", requireOwnerOrAdmin, async (c) => {
  const db = createDb(c.env);
  const status = c.req.query("status");
  const limit = parseInt(c.req.query("limit") || "50");
  const offset = parseInt(c.req.query("offset") || "0");

  const conditions = [eq(equipmentFlags.status, "vendor_assigned")];
  if (status) conditions.push(eq(equipmentFlags.status, status as any));

  const flagsList = await db.select()
    .from(equipmentFlags)
    .where(and(...conditions))
    .orderBy(desc(equipmentFlags.createdAt))
    .limit(limit)
    .offset(offset);

  // Get dispatches for these flags
  const flagIds = flagsList.map(f => f.id);
  const dispatchesList = flagIds.length > 0
    ? await db.select().from(dispatches).where(inArray(dispatches.flag_id, flagIds))
    : [];

  const combined = flagsList.map(flag => ({
    flag,
    dispatch: dispatchesList.find(d => d.flag_id === flag.id) || null,
  }));

  return c.json({ success: true, data: combined });
});

export default app;
