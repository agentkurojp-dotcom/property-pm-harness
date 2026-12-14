import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { flags } from "./flags";
import { vendors } from "./vendors";

export const dispatches = sqliteTable("dispatches", {
  id: text("id").primaryKey(),
  flag_id: text("flag_id").references(() => flags.id, { onDelete: "set null" }),
  vendor_id: text("vendor_id").references(() => vendors.id, { onDelete: "set null" }),
  status: text("status", {
    enum: [
      "pending",
      "dispatched",
      "en_route",
      "on_site",
      "in_progress",
      "completed",
      "cancelled",
      "quote_submitted",
      "quote_approved",
      "quote_rejected",
    ],
  }).notNull().default("pending"),
  quote: real("quote"),
  timestamp: text("timestamp").notNull().default(sql`CURRENT_TIMESTAMP`),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  flagIdIdx: index("dispatches_flag_id_idx").on(table.flag_id),
  vendorIdIdx: index("dispatches_vendor_id_idx").on(table.vendor_id),
  statusIdx: index("dispatches_status_idx").on(table.status),
  timestampIdx: index("dispatches_timestamp_idx").on(table.timestamp),
}));

export type Dispatch = typeof dispatches.$inferSelect;
export type DispatchInsert = typeof dispatches.$inferInsert;
export type DispatchUpdate = Partial<DispatchInsert>;