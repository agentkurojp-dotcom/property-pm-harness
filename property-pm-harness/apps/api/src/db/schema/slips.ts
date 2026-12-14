import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { tenancies } from "./tenancies";
import { tenants } from "./tenants";
import { properties } from "./properties";

export const slips = sqliteTable("slips", {
  id: text("id").primaryKey(),
  tenant_id: text("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  property_id: text("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  room: text("room").notNull(),
  billing_month: text("billing_month").notNull(),
  expected_amount: real("expected_amount").notNull(),
  method: text("method", { enum: ["cash", "transfer", "card", "other"] }).notNull(),
  paid_amount: real("paid_amount").notNull().default(0),
  payer_name: text("payer_name"),
  ref_code: text("ref_code"),
  slip_verification: text("slip_verification"),
  status: text("status", { enum: ["pending", "verified", "rejected", "cancelled"] }).notNull().default("pending"),
  ai_analysis: text("ai_analysis", { mode: "json" }).$type<Record<string, any>>(),
  chat_history: text("chat_history", { mode: "json" }).$type<any[]>(),
  tawi_status: text("tawi_status"),
  tawi_note: text("tawi_note"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  tenantIdIdx: index("slips_tenant_id_idx").on(table.tenant_id),
  propertyIdIdx: index("slips_property_id_idx").on(table.property_id),
  roomIdx: index("slips_room_idx").on(table.room),
  billingMonthIdx: index("slips_billing_month_idx").on(table.billing_month),
  statusIdx: index("slips_status_idx").on(table.status),
}));

export type Slip = typeof slips.$inferSelect;
export type SlipInsert = typeof slips.$inferInsert;
export type SlipUpdate = Partial<SlipInsert>;