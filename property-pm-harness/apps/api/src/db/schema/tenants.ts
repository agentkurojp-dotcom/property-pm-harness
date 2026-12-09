import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { users } from "./users";

export const tenants = sqliteTable("tenants", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type", { enum: ["individual", "corporation"] }).notNull().default("individual"),
  corporation: text("corporation"),
  nationality: text("nationality").default("日本"),
  language: text("language").default("ja"),
  line_id: text("line_id"),
  phone: text("phone"),
  move_status: text("move_status", { enum: ["current", "moving_in", "moving_out", "moved_out"] }).notNull().default("current"),
  next_move: text("next_move"),
  note: text("note"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  nameIdx: index("tenants_name_idx").on(table.name),
  typeIdx: index("tenants_type_idx").on(table.type),
  moveStatusIdx: index("tenants_move_status_idx").on(table.move_status),
}));

export type Tenant = typeof tenants.$inferSelect;
export type TenantInsert = typeof tenants.$inferInsert;
export type TenantUpdate = Partial<TenantInsert>;