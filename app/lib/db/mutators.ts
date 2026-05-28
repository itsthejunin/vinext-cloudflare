import { eq, sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import type { AppDB } from "./index";
import { posts, aiMetadata } from "./schema";

// ── Zod insert schemas ────────────────────────────────────────────────────────

export const insertPostSchema = createInsertSchema(posts, {
  title: z.string().min(1).max(500),
  content: z.string().min(1),
});

export const insertAiMetadataSchema = createInsertSchema(aiMetadata);

export type InsertPost = z.infer<typeof insertPostSchema>;
export type InsertAiMetadata = z.infer<typeof insertAiMetadataSchema>;

// ── Mutators ──────────────────────────────────────────────────────────────────

export async function createPost(db: AppDB, data: { title: string; content: string }) {
  const uid = crypto.randomUUID();
  await db.insert(posts).values({ uid, ...data }).run();
  return uid;
}

export async function updatePost(
  db: AppDB,
  uid: string,
  data: Partial<{ title: string; content: string }>
) {
  await db
    .update(posts)
    .set({ ...data, updatedAt: sql`(datetime('now'))` })
    .where(eq(posts.uid, uid))
    .run();
}

export async function deletePost(db: AppDB, uid: string) {
  await db.delete(posts).where(eq(posts.uid, uid)).run();
}

export async function upsertAiMetadata(
  db: AppDB,
  data: { postUid: string; model: string; summary: string; tags: string }
) {
  await db
    .update(posts)
    .set({
      aiSummary: data.summary,
      aiTags: data.tags,
      updatedAt: sql`(datetime('now'))`,
    })
    .where(eq(posts.uid, data.postUid))
    .run();

  await db
    .insert(aiMetadata)
    .values({ uid: crypto.randomUUID(), ...data })
    .run();
}
