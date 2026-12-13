import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import type { AppEnv } from "../lib/env";
import { requireAuth, requireOwnerOrAdmin, getCurrentUser } from "../middleware/auth";
import { TenantInquiryService } from "../services/tenant_inquiry_service";

const app = new Hono<AppEnv>();

const createInquirySchema = z.object({
  propertyId: z.string().uuid(),
  tenantId: z.string().uuid().optional(),
  category: z.enum(["maintenance", "billing", "noise", "safety", "other"]),
  subject: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

const updateInquirySchema = z.object({
  category: z.enum(["maintenance", "billing", "noise", "safety", "other"]).optional(),
  subject: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(5000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  status: z.enum(["open", "triaged", "in_progress", "resolved", "closed"]).optional(),
  assignedTo: z.string().uuid().optional(),
});

// POST /api/tenant-inquiries - Create new inquiry
app.post("/", requireAuth, zValidator("json", createInquirySchema), async (c) => {
  const user = getCurrentUser(c);
  const data = c.req.valid("json");

  const inquiry = await TenantInquiryService.createInquiry(c.env, {
    propertyId: data.propertyId,
    tenantId: data.tenantId || user.id,
    category: data.category,
    subject: data.subject,
    description: data.description,
    priority: data.priority,
  });

  return c.json({ success: true, data: inquiry }, 201);
});

// GET /api/tenant-inquiries - List inquiries with filters
app.get("/", requireAuth, async (c) => {
  const user = getCurrentUser(c);
  const status = c.req.query("status");
  const category = c.req.query("category");
  const propertyId = c.req.query("propertyId");
  const limit = parseInt(c.req.query("limit") || "50");
  const offset = parseInt(c.req.query("offset") || "0");

  const filters: any = { limit, offset };
  
  // Tenants can only see their own inquiries
  if (user.role === "tenant") {
    filters.tenantId = user.id;
  } else {
    if (propertyId) filters.propertyId = propertyId;
  }
  if (status) filters.status = status;
  if (category) filters.category = category;

  const result = await TenantInquiryService.listInquiries(c.env, filters);
  return c.json({ success: true, ...result });
});

// GET /api/tenant-inquiries/:id - Get single inquiry
app.get("/:id", requireAuth, async (c) => {
  const user = getCurrentUser(c);
  const id = c.req.param("id");

  const inquiry = await TenantInquiryService.getInquiry(c.env, id);

  if (!inquiry) {
    throw new HTTPException(404, { message: "Inquiry not found" });
  }

  // Check authorization
  if (user.role === "tenant" && inquiry.tenantId !== user.id) {
    throw new HTTPException(403, { message: "Forbidden" });
  }

  return c.json({ success: true, data: inquiry });
});

// PATCH /api/tenant-inquiries/:id - Update inquiry
app.patch("/:id", requireAuth, zValidator("json", updateInquirySchema), async (c) => {
  const user = getCurrentUser(c);
  const id = c.req.param("id");
  const data = c.req.valid("json");

  const existing = await TenantInquiryService.getInquiry(c.env, id);
  if (!existing) {
    throw new HTTPException(404, { message: "Inquiry not found" });
  }

  // Check authorization
  if (user.role === "tenant" && existing.tenantId !== user.id) {
    throw new HTTPException(403, { message: "Forbidden" });
  }

  // Only staff/admin/owner can change status and assignment
  const allowedFields = user.role === "tenant" ? ["subject", "description"] : Object.keys(data);
  const filteredData = Object.fromEntries(
    Object.entries(data).filter(([key]) => allowedFields.includes(key))
  );

  const updated = await TenantInquiryService.updateInquiry(c.env, id, filteredData);
  return c.json({ success: true, data: updated });
});

// POST /api/tenant-inquiries/:id/resolve - Resolve inquiry
app.post("/:id/resolve", requireOwnerOrAdmin, async (c) => {
  const id = c.req.param("id");

  const updated = await TenantInquiryService.resolveInquiry(c.env, id);
  if (!updated) {
    throw new HTTPException(404, { message: "Inquiry not found" });
  }

  return c.json({ success: true, data: updated });
});

// POST /api/tenant-inquiries/:id/assign - Assign inquiry
app.post("/:id/assign", requireOwnerOrAdmin, zValidator("json", z.object({
  assigneeId: z.string().uuid(),
})), async (c) => {
  const id = c.req.param("id");
  const { assigneeId } = c.req.valid("json");

  const updated = await TenantInquiryService.assignInquiry(c.env, id, assigneeId);
  if (!updated) {
    throw new HTTPException(404, { message: "Inquiry not found" });
  }

  return c.json({ success: true, data: updated });
});

export default app;
