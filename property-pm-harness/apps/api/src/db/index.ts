import { drizzle } from "drizzle-orm/d1";
import type { Env } from "../lib/env";
import * as schema from "./schema";

export function createDb(env: Env) {
  return drizzle(env.DB, { schema });
}

export type Db = ReturnType<typeof createDb>;
export { schema };