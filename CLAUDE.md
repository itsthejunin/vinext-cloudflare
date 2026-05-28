# vinext-cloudflare-starter — Agent Guide

## Project

vinext (Next.js API surface on Vite) + Cloudflare Workers + Alchemy IaC.

**Stack:** vinext, @cloudflare/vite-plugin, @vitejs/plugin-rsc, Alchemy, Tailwind CSS v3, Bun.

## Key Pattern: `cloudflare:workers` in Server Components

Static `import { env } from "cloudflare:workers"` **does not work** in RSC server components with `@cloudflare/vite-plugin`. The module resolves too early, before workerd provides the bindings.

**Always use dynamic import inside try/catch:**

```tsx
// ✅ Server Component or Page
async function getEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export default async function Page() {
  const env = await getEnv();
  const db = env?.DB ?? null;
  // ...
}
```

```ts
// ✅ API Route
async function cf() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export async function GET() {
  const env = await cf();
  if (!env) return NextResponse.json([], { status: 503 });
  // ...
}
```

```ts
// ✅ Server Action ("use server" file)
"use server";

export async function getStats() {
  try {
    const mod = await import("cloudflare:workers");
    const env = (mod as any).env ?? {};
    // ... use env.DB, env.CACHE, etc.
  } catch {
    return { posts: 0, /* fallback */ };
  }
}
```

API routes and server actions use the same pattern — no static `import { env }`.

## Cloudflare Explorer API (Local Dev)

When `vp dev` is running, a local dev API is available at:

```
http://localhost:5173/cdn-cgi/explorer/api
```

This exposes endpoints to list/query/manage local Cloudflare resources:

| Resource | Typical endpoint |
|---|---|
| D1 Databases | `GET /cdn-cgi/explorer/api/d1/database` |
| KV Namespaces | `GET /cdn-cgi/explorer/api/kv/namespace` |
| R2 Buckets | `GET /cdn-cgi/explorer/api/r2/bucket` |
| Workflows | `GET /cdn-cgi/explorer/api/workflow` |
| Durable Objects | `GET /cdn-cgi/explorer/api/durable-object` |

Use these to inspect local state without hitting the app's API routes.

Fetch the OpenAPI schema: `GET http://localhost:5173/cdn-cgi/explorer/api`

## Architecture

```
vp dev                    # Dev server (workerd via @cloudflare/vite-plugin)
  └─ worker/index.ts      # Worker entry (fetch, Workflow, queue consumer)
       └─ handler.fetch() # Delegates to vinext RSC/SSR handler
            ├─ RSC Server Components  → dynamic import("cloudflare:workers")
            ├─ Pages/Client Components → fetch("/api/...")
            ├─ API Routes (app/api/)  → dynamic import("cloudflare:workers")
            └─ Server Actions         → dynamic import("cloudflare:workers")

alchemy deploy            # Deploy (creates infra, deploys built worker)
  └─ alchemy.run.ts       # IaC: D1, KV, R2, Queue, AI, Workflow, Worker
```

## Bindings

Defined in two places (keep in sync):

| File | Purpose |
|---|---|
| `wrangler.jsonc` | Local dev — `@cloudflare/vite-plugin` reads from here |
| `alchemy.run.ts` | Deploy — Alchemy creates/attaches real resources |

## Commands

| Command | What it does |
|---|---|
| `bun run dev` | Kill + clean + `vp dev` |
| `bun run dev:fresh` | Same + wipes all `.wrangler` state |
| `bun run dev:db:migrate` | Run D1 migrations locally |
| `bun run dev:infra` | `alchemy dev` (real infra) |
| `bun run kill` | Kill dev servers on ports 5173-5180 |
| `bun run clean` | Remove `dist .next .wrangler/state` |
| `bun run status` | Show what's running |
| `bun run wipe` | Delete `node_modules` + reinstall |
| `bun run build` | `vp build` |
| `bun run deploy` | Build + `alchemy deploy` |
| `bun run destroy` | `alchemy destroy` |

## D1 Local Migrations

After `bun run dev:fresh`, D1 tables must be created:

```sh
bun run dev:db:migrate
```

This runs `migrations/001_create_tables.sql` against the local SQLite D1.

## Gotchas

- **No static `import { env } from "cloudflare:workers"` in RSC/SSR.** Use dynamic `import()` inside try/catch in every file.
- **Bindings are request-scoped.** Don't cache `env` across requests in module-level variables.
- **`wrangler.jsonc` and `alchemy.run.ts` must declare the same bindings.** Alchemy reads wrangler.jsonc during deploy.
- **`ai` binding always calls remote API** (even in local dev). Warning is expected.
- **Pages that need bindings are server components (`app/d1/[id]/page.tsx`) or client components that call API routes/server actions.** Never server components with static `cloudflare:workers` import.
