"use server";

import { getDb } from "../app/lib/db";
import { count } from "drizzle-orm";
import { posts } from "../app/lib/db/schema";

export async function getStats() {
  try {
    const mod = await import("cloudflare:workers");
    const env = (mod as any).env ?? {};

    const db = await getDb();
    const [postCountRow, cacheKeys, uploads] = await Promise.all([
      db
        ? db.select({ value: count() }).from(posts).get()
        : Promise.resolve({ value: 0 }),
      env.CACHE
        ? env.CACHE.list().then((r: { keys: unknown[] }) => r.keys.length)
        : Promise.resolve(0),
      env.UPLOADS
        ? env.UPLOADS.list().then((r: { objects: unknown[] }) => r.objects.length)
        : Promise.resolve(0),
    ]);

    return {
      posts: postCountRow?.value ?? 0,
      cacheKeys,
      uploads,
      ai: "Online",
      workflows: 0,
    };
  } catch {
    return { posts: 0, cacheKeys: 0, uploads: 0, ai: "Online", workflows: 0 };
  }
}
