import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import { properties } from "./properties";
import { tenants } from "./tenants";
import { users } from "./users";

export const tenantInquiries = sqliteTable("tenant_inquiries", {
  id: text("id").primaryKey(),
  propertyId: text("property_id").references(() => properties.id, { onDelete: "cascade" }).notNull(),
  tenantId: text("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
  category: text("category", { enum: ["maintenance", "billing", "noise", "safety", "other"] }).notNull(),
  subject: text("subject").notNull(),
  description: text("description").notNull(),
  priority: text("priority", { enum: ["low", "medium", "high", "urgent"] }).notNull().default("medium"),
  status: text("status", { enum: ["open", "triaged", "in_progress", "resolved", "closed"] }).notNull().default("open"),
  aiClassification: text("ai_classification"),
  aiConfidence: real("ai_confidence"),
  slaDeadline: text("sla_deadline"), // ISO timestamp
  assignedTo: text("assigned_to").references(() => users.id, { onDelete: "set null" }),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  resolvedAt: text("resolved_at"),
}, (table) => ({
  propertyIdIdx: index("tenant_inquiries_property_id_idx").on(table.propertyId),
  tenantIdIdx: index("tenant_inquiries_tenant_id_idx").on(table.tenantId),
  statusIdx: index("tenant_inquiries_status_idx").on(table.status),
  categoryIdx: index("tenant_inquiries_category_idx").on(table.category),
}));

export const tenantInquiriesRelations = relations(tenantInquiries, ({ one }) => ({
  property: one(properties, { fields: [tenantInquiries.propertyId], references: [properties.id] }),
  tenant: one(tenants, { fields: [tenantInquiries.tenantId], references: [tenants.id] }),
  assignee: one(users, { fields: [tenantInquiries.assignedTo], references: [users.id] }),
}));

export type TenantInquiry = typeof tenantInquiries.$inferSelect;
export type NewTenantInquiry = typeof tenantInquiries.$inferInsert;
