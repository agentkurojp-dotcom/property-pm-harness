import { sqliteTable, text, integer, index, real } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { users } from "./users";

export const owners = sqliteTable("owners", {
  id: text("id").primaryKey(),
  user_id: text("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  type: text("type", { enum: ["individual", "corporation"] }).notNull().default("individual"),
  country: text("country").default("日本"),
  contact: text("contact"),
  phone: text("phone"),
  line: text("line"),
  tax_id: text("tax_id"),
  payment_method: text("payment_method"),
  wht_required: integer("wht_required", { mode: "boolean" }).notNull().default(false),
  note: text("note"),
  created_at: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updated_at: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  userIdIdx: index("owners_user_id_idx").on(table.user_id),
  typeIdx: index("owners_type_idx").on(table.type),
}));

export type Owner = typeof owners.$inferSelect;
export type OwnerInsert = typeof owners.$inferInsert;
export type OwnerUpdate = Partial<OwnerInsert>;