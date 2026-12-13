import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import { properties } from "./properties";
import { vendors } from "./vendors";
import { users } from "./users";
import { dispatches } from "./dispatches";

export const equipmentFlags = sqliteTable("equipment_flags", {
  id: text("id").primaryKey(),
  propertyId: text("property_id").references(() => properties.id, { onDelete: "cascade" }).notNull(),
  unitId: text("unit_id"),
  equipmentType: text("equipment_type", { enum: ["hvac", "plumbing", "electrical", "appliance", "structural", "other"] }).notNull(),
  equipmentName: text("equipment_name").notNull(),
  issueDescription: text("issue_description").notNull(),
  severity: text("severity", { enum: ["low", "medium", "high", "critical"] }).notNull().default("medium"),
  status: text("status", { enum: ["reported", "triaged", "vendor_assigned", "in_progress", "completed", "closed"] }).notNull().default("reported"),
  photos: text("photos", { mode: "json" }).$type<string[]>(),
  aiAnalysis: text("ai_analysis"),
  vendorId: text("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
  dispatchId: text("dispatch_id").references(() => dispatches.id, { onDelete: "set null" }),
  estimatedCost: real("estimated_cost"),
  actualCost: real("actual_cost"),
  reportedBy: text("reported_by").references(() => users.id, { onDelete: "cascade" }).notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  completedAt: text("completed_at"),
}, (table) => ({
  propertyIdIdx: index("equipment_flags_property_id_idx").on(table.propertyId),
  vendorIdIdx: index("equipment_flags_vendor_id_idx").on(table.vendorId),
  statusIdx: index("equipment_flags_status_idx").on(table.status),
  equipmentTypeIdx: index("equipment_flags_equipment_type_idx").on(table.equipmentType),
}));

export const equipmentFlagsRelations = relations(equipmentFlags, ({ one }) => ({
  property: one(properties, { fields: [equipmentFlags.propertyId], references: [properties.id] }),
  vendor: one(vendors, { fields: [equipmentFlags.vendorId], references: [vendors.id] }),
  dispatch: one(dispatches, { fields: [equipmentFlags.dispatchId], references: [dispatches.id] }),
  reporter: one(users, { fields: [equipmentFlags.reportedBy], references: [users.id] }),
}));

export type EquipmentFlag = typeof equipmentFlags.$inferSelect;
export type NewEquipmentFlag = typeof equipmentFlags.$inferInsert;
