import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { owners } from "./owners";

export const properties = sqliteTable("properties", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  short_name: text("short_name"),
  owner_id: text("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
  rooms: integer("rooms").notNull().default(1),
  address: text("address").notNull(),
  area: text("area"),
  status: text("status", { enum: ["active", "inactive", "maintenance"] }).notNull().default("active"),
  rent_sum: real("rent_sum").notNull().default(0),
  contract_type: text("contract_type"),
  note: text("note"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  ownerIdIdx: index("properties_owner_id_idx").on(table.owner_id),
  statusIdx: index("properties_status_idx").on(table.status),
  areaIdx: index("properties_area_idx").on(table.area),
}));

export type Property = typeof properties.$inferSelect;
export type PropertyInsert = typeof properties.$inferInsert;
export type PropertyUpdate = Partial<PropertyInsert>;