import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { properties } from "./properties";
import { tenancies } from "./tenancies";
import { tenants } from "./tenants";
import { vendors } from "./vendors";
import { users } from "./users";

export const flags = sqliteTable("flags", {
  id: text("id").primaryKey(),
  type: text("type", { enum: ["maintenance", "complaint", "inquiry", "payment", "contract", "inspection", "other"] }).notNull(),
  title: text("title").notNull(),
  property_id: text("property_id").references(() => properties.id, { onDelete: "set null" }),
  room: text("room"),
  tenant_id: text("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
  vendor_id: text("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
  assignee_id: text("assignee_id").references(() => users.id, { onDelete: "set null" }),
  status: text("status", { enum: ["open", "in_progress", "waiting", "resolved", "closed"] }).notNull().default("open"),
  priority: text("priority", { enum: ["low", "normal", "high", "urgent"] }).notNull().default("normal"),
  timestamp: text("timestamp").notNull().default(sql`CURRENT_TIMESTAMP`),
  source: text("source", { enum: ["line", "email", "phone", "portal", "walk_in", "system"] }).notNull().default("portal"),
  note: text("note"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  propertyIdIdx: index("flags_property_id_idx").on(table.property_id),
  tenantIdIdx: index("flags_tenant_id_idx").on(table.tenant_id),
  vendorIdIdx: index("flags_vendor_id_idx").on(table.vendor_id),
  assigneeIdIdx: index("flags_assignee_id_idx").on(table.assignee_id),
  statusIdx: index("flags_status_idx").on(table.status),
  priorityIdx: index("flags_priority_idx").on(table.priority),
  typeIdx: index("flags_type_idx").on(table.type),
  timestampIdx: index("flags_timestamp_idx").on(table.timestamp),
}));

export type Flag = typeof flags.$inferSelect;
export type FlagInsert = typeof flags.$inferInsert;
export type FlagUpdate = Partial<FlagInsert>;