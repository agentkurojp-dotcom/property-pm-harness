import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { AppEnv } from "../lib/env";
import { requireAuth, requireOwnerOrAdmin, getCurrentUser } from "../middleware/auth";
import { EquipmentFlagService } from "../services/equipment_flag_service";

const app = new Hono<AppEnv>();

const createFlagSchema = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  equipmentType: z.enum(["hvac", "plumbing", "electrical", "appliance", "structural", "other"]),
  equipmentName: z.string().min(1).max(200),
  issueDescription: z.string().min(1).max(5000),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  photos: z.array(z.string().url()).optional(),
});

const updateFlagSchema = z.object({
  equipmentType: z.enum(["hvac", "plumbing", "electrical", "appliance", "structural", "other"]).optional(),
  equipmentName: z.string().min(1).max(200).optional(),
  issueDescription: z.string().min(1).max(5000).optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).optional(),
  status: z.enum(["reported", "triaged", "vendor_assigned", "in_progress", "completed", "closed"]).optional(),
  vendorId: z.string().uuid().optional(),
  dispatchId: z.string().uuid().optional(),
  estimatedCost: z.number().optional(),
  actualCost: z.number().optional(),
  aiAnalysis: z.string().optional(),
});

// POST /api/equipment-flags - Create equipment flag
app.post("/", requireAuth, zValidator("json", createFlagSchema), async (c) => {
  const user = getCurrentUser(c);
  const data = c.req.valid("json");

  const flag = await EquipmentFlagService.createFlag(c.env, {
    propertyId: data.propertyId,
    unitId: data.unitId,
    equipmentType: data.equipmentType,
    equipmentName: data.equipmentName,
    issueDescription: data.issueDescription,
    severity: data.severity,
    photos: data.photos,
    reportedBy: user.id,
  });

  return c.json({ success: true, data: flag }, 201);
});

// GET /api/equipment-flags - List equipment flags
app.get("/", requireAuth, async (c) => {
  const user = getCurrentUser(c);
  const status = c.req.query("status");
  const equipmentType = c.req.query("equipmentType");
  const propertyId = c.req.query("propertyId");
  const severity = c.req.query("severity");
  const limit = parseInt(c.req.query("limit") || "50");
  const offset = parseInt(c.req.query("offset") || "0");

  const filters: any = { limit, offset };
  if (status) filters.status = status;
  if (equipmentType) filters.equipmentType = equipmentType;
  if (propertyId) filters.propertyId = propertyId;
  if (severity) filters.severity = severity;

  const result = await EquipmentFlagService.listFlags(c.env, filters);
  return c.json({ success: true, ...result });
});

// GET /api/equipment-flags/:id - Get single flag
app.get("/:id", requireAuth, async (c) => {
  const id = c.req.param("id");

  const flag = await EquipmentFlagService.getFlag(c.env, id);
  if (!flag) {
    throw new HTTPException(404, { message: "Equipment flag not found" });
  }

  return c.json({ success: true, data: flag });
});

// PATCH /api/equipment-flags/:id - Update flag
app.patch("/:id", requireAuth, zValidator("json", updateFlagSchema), async (c) => {
  const user = getCurrentUser(c);
  const id = c.req.param("id");
  const data = c.req.valid("json");

  const existing = await EquipmentFlagService.getFlag(c.env, id);
  if (!existing) {
    throw new HTTPException(404, { message: "Equipment flag not found" });
  }

  // Check authorization - tenants can only update their own reports
  if (user.role === "tenant" && existing.reportedBy !== user.id) {
    throw new HTTPException(403, { message: "Forbidden" });
  }

  const updated = await EquipmentFlagService.updateFlag(c.env, id, data);
  return c.json({ success: true, data: updated });
});

// POST /api/equipment-flags/:id/assign-vendor - Assign vendor
app.post("/:id/assign-vendor", requireOwnerOrAdmin, zValidator("json", z.object({
  vendorId: z.string().uuid(),
})), async (c) => {
  const id = c.req.param("id");
  const { vendorId } = c.req.valid("json");

  const updated = await EquipmentFlagService.assignVendor(c.env, id, vendorId);
  if (!updated) {
    throw new HTTPException(404, { message: "Equipment flag not found" });
  }

  return c.json({ success: true, data: updated });
});

// POST /api/equipment-flags/:id/complete - Complete flag
app.post("/:id/complete", requireOwnerOrAdmin, zValidator("json", z.object({
  actualCost: z.number().optional(),
})), async (c) => {
  const id = c.req.param("id");
  const { actualCost } = c.req.valid("json");

  const updated = await EquipmentFlagService.completeFlag(c.env, id, actualCost);
  if (!updated) {
    throw new HTTPException(404, { message: "Equipment flag not found" });
  }

  return c.json({ success: true, data: updated });
});

export default app;
