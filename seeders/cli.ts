#!/usr/bin/env bun
/**
 * Vinext DB Seeder CLI
 *
 * Usage:
 *   bun run db:seed                         # run DatabaseSeeder (all seeders)
 *   bun run db:seed PostSeeder              # run a specific seeder
 *   bun run db:seed --fresh                 # truncate app tables, then seed
 *   bun run db:seed --fresh-all             # truncate ALL tables, then seed
 *   bun run db:seed --count=50              # override record count (default: 20)
 *   bun run db:seed --seed=42               # faker seed for reproducible data
 *   bun run db:seed --list                  # list all available seeders
 *
 * Combine flags freely:
 *   bun run db:seed PostSeeder --fresh --count=50 --seed=42
 */

import { getSeedDb, getDbPath } from "./_db";
import { DatabaseSeeder } from "./DatabaseSeeder";
import { PostSeeder } from "./PostSeeder";
import { UserSeeder } from "./UserSeeder";
import { AiMetadataSeeder } from "./AiMetadataSeeder";
import type { Seeder } from "./_base";
import { posts, aiMetadata, user, session, account, verification } from "../app/lib/db/schema";

// ── ANSI colours ─────────────────────────────────────────────────────────────

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
  gray: "\x1b[90m",
  magenta: "\x1b[35m",
};

const ok = `${c.green}✓${c.reset}`;
const fail = `${c.red}✗${c.reset}`;
const info = `${c.cyan}›${c.reset}`;

// ── Seeder registry ──────────────────────────────────────────────────────────
// To register a new seeder, add it here.

const REGISTRY: Record<string, Seeder> = {
  DatabaseSeeder: new DatabaseSeeder(),
  PostSeeder: new PostSeeder(),
  UserSeeder: new UserSeeder(),
  AiMetadataSeeder: new AiMetadataSeeder(),
};

// ── CLI arg parsing ──────────────────────────────────────────────────────────

const argv = process.argv.slice(2);

const flags = {
  fresh: argv.includes("--fresh"),
  freshAll: argv.includes("--fresh-all"),
  list: argv.includes("--list"),
  count: Number(argv.find((a) => a.startsWith("--count="))?.split("=")[1] ?? "20"),
  seed: argv.find((a) => a.startsWith("--seed="))
    ? Number(argv.find((a) => a.startsWith("--seed="))!.split("=")[1])
    : undefined,
  seeder: argv.find((a) => !a.startsWith("-")) ?? "DatabaseSeeder",
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function pad(str: string, width: number, char = "."): string {
  const plain = str.replace(/\x1b\[[0-9;]*m/g, ""); // strip ANSI for length
  const padding = Math.max(2, width - plain.length);
  return str + c.dim + char.repeat(padding) + c.reset;
}

function formatMs(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
}

// ── --list ───────────────────────────────────────────────────────────────────

if (flags.list) {
  console.log(`\n  ${c.bold}Available seeders${c.reset}\n`);
  for (const [name, seeder] of Object.entries(REGISTRY)) {
    const isDefault = name === "DatabaseSeeder";
    console.log(
      `  ${c.cyan}${name}${c.reset}${isDefault ? c.dim + " (default)" + c.reset : ""}`
    );
    console.log(`  ${c.gray}${seeder.description}${c.reset}\n`);
  }
  process.exit(0);
}

// ── Validate chosen seeder ───────────────────────────────────────────────────

const chosenSeeder = REGISTRY[flags.seeder];

if (!chosenSeeder) {
  console.error(
    `\n  ${fail} Unknown seeder: ${c.yellow}${flags.seeder}${c.reset}`
  );
  console.error(
    `  Available: ${Object.keys(REGISTRY).join(", ")}\n`
  );
  process.exit(1);
}

if (isNaN(flags.count) || flags.count < 1) {
  console.error(`\n  ${fail} --count must be a positive integer\n`);
  process.exit(1);
}

// ── Banner ───────────────────────────────────────────────────────────────────

console.log(`
  ${c.bold}${c.magenta}Vinext DB Seeder${c.reset}
`);

const dbPath = getDbPath();
console.log(
  `  ${c.gray}database${c.reset}  ${c.dim}${dbPath ?? "not found"}${c.reset}`
);
console.log(
  `  ${c.gray}seeder  ${c.reset}  ${c.cyan}${flags.seeder}${c.reset}`
);
console.log(
  `  ${c.gray}count   ${c.reset}  ${flags.count}`
);
if (flags.seed !== undefined) {
  console.log(`  ${c.gray}faker seed${c.reset}  ${flags.seed}`);
}
console.log();

// ── Connect ──────────────────────────────────────────────────────────────────

const db = getSeedDb();

// ── --fresh / --fresh-all ─────────────────────────────────────────────────────

if (flags.fresh || flags.freshAll) {
  const appTables = [
    { label: "ai_metadata", del: () => db.delete(aiMetadata).run() },
    { label: "posts", del: () => db.delete(posts).run() },
  ];

  const authTables = [
    { label: "session", del: () => db.delete(session).run() },
    { label: "account", del: () => db.delete(account).run() },
    { label: "verification", del: () => db.delete(verification).run() },
    { label: "user", del: () => db.delete(user).run() },
  ];

  const toTruncate = flags.freshAll
    ? [...appTables, ...authTables]
    : appTables;

  const labels = toTruncate.map((t) => c.yellow + t.label + c.reset).join(", ");
  process.stdout.write(`  ${info} Truncating  ${labels} … `);

  try {
    for (const t of toTruncate) t.del();
    console.log(ok);
  } catch (err) {
    console.log(fail);
    console.error(`\n  ${fail} ${err}\n`);
    process.exit(1);
  }
  console.log();
}

// ── Run seeder ────────────────────────────────────────────────────────────────

console.log(
  `  ${c.bold}Running ${c.cyan}${flags.seeder}${c.reset}\n`
);

// Wrap individual seeders to capture timing + counts.
// DatabaseSeeder runs its children sequentially with individual reporting.
// All other seeders run as a single step.

if (flags.seeder === "DatabaseSeeder") {
  // Run children individually so each line shows its own timing
  const children: Seeder[] = [
    REGISTRY["UserSeeder"],
    REGISTRY["PostSeeder"],
    REGISTRY["AiMetadataSeeder"],
  ];

  const globalStart = performance.now();

  for (const child of children) {
    const label = pad(`  ${ok} ${c.cyan}${child.name}${c.reset}`, 46);
    const t0 = performance.now();
    await child.run(db, { count: flags.count, seed: flags.seed });
    const elapsed = Math.round(performance.now() - t0);
    console.log(`${label} ${c.green}done${c.reset}  ${c.gray}${formatMs(elapsed)}${c.reset}`);
  }

  const total = Math.round(performance.now() - globalStart);
  console.log(
    `\n  ${ok} ${c.bold}Seeding completed${c.reset} in ${c.green}${formatMs(total)}${c.reset}\n`
  );
} else {
  const label = pad(`  ${ok} ${c.cyan}${chosenSeeder.name}${c.reset}`, 46);
  const t0 = performance.now();
  await chosenSeeder.run(db, { count: flags.count, seed: flags.seed });
  const elapsed = Math.round(performance.now() - t0);
  console.log(`${label} ${c.green}done${c.reset}  ${c.gray}${formatMs(elapsed)}${c.reset}`);
  console.log(
    `\n  ${ok} ${c.bold}Seeding completed${c.reset} in ${c.green}${formatMs(elapsed)}${c.reset}\n`
  );
}
