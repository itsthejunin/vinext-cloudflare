import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { readdirSync, statSync, existsSync } from "fs";
import { join } from "path";
import * as schema from "../app/lib/db/schema";
import type { AppSeedDb } from "./_base";

/** Recursively find the first non-metadata SQLite file under a directory. */
function findDbFile(dir: string): string | null {
  if (!existsSync(dir)) return null;
  try {
    for (const entry of readdirSync(dir)) {
      const fullPath = join(dir, entry);
      const stat = statSync(fullPath);
      if (stat.isDirectory()) {
        const found = findDbFile(fullPath);
        if (found) return found;
      } else if (
        entry.endsWith(".sqlite") &&
        entry !== "metadata.sqlite"
      ) {
        return fullPath;
      }
    }
  } catch { /* ignore */ }
  return null;
}

export function getSeedDb(): AppSeedDb {
  const dbPath = findDbFile(".wrangler/state/v3/d1");

  if (!dbPath) {
    console.error("\n  \x1b[31m✗\x1b[0m D1 SQLite database not found.");
    console.error("    Run \x1b[36mbun run dev:db:migrate\x1b[0m first to create the database.\n");
    process.exit(1);
  }

  const sqlite = new Database(dbPath);
  // Match Cloudflare D1 behaviour
  sqlite.exec("PRAGMA foreign_keys = ON;");

  return drizzle(sqlite, { schema });
}

export function getDbPath(): string | null {
  return findDbFile(".wrangler/state/v3/d1");
}
