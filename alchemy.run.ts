import alchemy from "alchemy";
import {
  Vite,
  D1Database,
  KVNamespace,
  R2Bucket,
  Queue,
  Ai,
  Workflow,
  DurableObject,
} from "alchemy/cloudflare";

const app = await alchemy("vinext-cloudflare-starter");

// ── Infra ──────────────────────────────────────────────────────────

export const db = await D1Database("content-db", {
  name: "content-hub-db",
  migrationsDir: "./migrations",
});

export const cache = await KVNamespace("cache", {
  title: "content-hub-cache",
});

export const uploads = await R2Bucket("uploads", {
  name: "content-hub-uploads",
});

export const taskQueue = await Queue<{
  type: "process-post" | "invalidate-cache";
  payload: Record<string, unknown>;
}>("task-queue");

const ai = Ai();

export const contentWorkflow = Workflow("content-processor", {
  className: "ContentProcessor",
});

export const reminderAgent = DurableObject("ReminderAgent", {
  className: "ReminderAgent",
});

// ── Site (build + deploy) ──────────────────────────────────────────

const site = await Vite("content-hub", {
  name: "content-hub",
  entrypoint: "./worker/index.ts",
  bindings: {
    DB: db,
    CACHE: cache,
    UPLOADS: uploads,
    TASK_QUEUE: taskQueue,
    AI: ai,
    CONTENT_WORKFLOW: contentWorkflow,
    ReminderAgent: reminderAgent,
    vars: {
      BETTER_AUTH_URL: "https://your-production-url.workers.dev",
      VAPID_SUBJECT: "mailto:you@example.com",
      VAPID_PUBLIC_KEY: "process.env.VAPID_PUBLIC_KEY",
      VAPID_PRIVATE_KEY: "process.env.VAPID_PRIVATE_KEY",
    },
  },
  eventSources: [
    {
      queue: taskQueue,
      settings: {
        batchSize: 5,
        maxConcurrency: 2,
        maxRetries: 3,
        maxWaitTimeMs: 3000,
      },
    },
  ],
  // Tells alchemy dev how to run the dev server.
  // The dev server itself is managed by @cloudflare/vite-plugin,
  // which reads bindings from wrangler.jsonc.
  // Alchemy creates the real infra; vp dev provides workerd locally.
  dev: {
    command: "vp dev",
    domain: "localhost:5173",
  },
});

console.log({ url: site.url });

await app.finalize();
