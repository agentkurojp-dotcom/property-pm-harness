import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { properties } from "./properties";
import { tenants } from "./tenants";

export const tenancies = sqliteTable("tenancies", {
  id: text("id").primaryKey(),
  tenant_id: text("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  property_id: text("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  room: text("room").notNull(),
  rent: real("rent").notNull(),
  start_date: text("start_date").notNull(),
  end_date: text("end_date"),
  bill_split: real("bill_split").notNull().default(1),
  status: text("status", { enum: ["active", "ended", "pending"] }).notNull().default("pending"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  tenantIdIdx: index("tenancies_tenant_id_idx").on(table.tenant_id),
  propertyIdIdx: index("tenancies_property_id_idx").on(table.property_id),
  statusIdx: index("tenancies_status_idx").on(table.status),
  roomIdx: index("tenancies_room_idx").on(table.room),
}));

export type Tenancy = typeof tenancies.$inferSelect;
export type TenancyInsert = typeof tenancies.$inferInsert;
export type TenancyUpdate = Partial<TenancyInsert>;