import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const vendors = sqliteTable("vendors", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  trade: text("trade").notNull(),
  area: text("area"),
  assigned_condo: text("assigned_condo"),
  phone: text("phone"),
  rating: real("rating").default(0),
  note: text("note"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  tradeIdx: index("vendors_trade_idx").on(table.trade),
  areaIdx: index("vendors_area_idx").on(table.area),
  assignedCondoIdx: index("vendors_assigned_condo_idx").on(table.assigned_condo),
}));

export type Vendor = typeof vendors.$inferSelect;
export type VendorInsert = typeof vendors.$inferInsert;
export type VendorUpdate = Partial<VendorInsert>;