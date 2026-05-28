import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export type AppDB = ReturnType<typeof drizzle<typeof schema>>;

// For API routes and Server Components — uses dynamic import to respect CF Workers binding lifecycle
export async function getDb(): Promise<AppDB | null> {
  try {
    const mod = await import("cloudflare:workers");
    const d1: D1Database | undefined = (mod as any).env?.DB;
    if (!d1) return null;
    return drizzle(d1, { schema });
  } catch {
    return null;
  }
}

// For worker/index.ts — the Worker entry already receives env directly, no dynamic import needed
export function getDbFromBinding(d1: D1Database): AppDB {
  return drizzle(d1, { schema });
}
