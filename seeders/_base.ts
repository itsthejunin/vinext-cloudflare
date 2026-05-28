import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import type * as schema from "../app/lib/db/schema";

export type AppSeedDb = BunSQLiteDatabase<typeof schema>;

export interface SeederOptions {
  /** Number of records to generate (default: 20) */
  count: number;
  /** Faker seed for reproducible data */
  seed?: number;
}

export interface Seeder {
  readonly name: string;
  /** Short description shown in --list */
  readonly description: string;
  run(db: AppSeedDb, options: SeederOptions): Promise<void> | void;
}
