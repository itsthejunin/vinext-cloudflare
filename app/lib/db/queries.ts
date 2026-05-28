import { eq, desc } from "drizzle-orm";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import type { AppDB } from "./index";
import { posts, aiMetadata } from "./schema";

// ── Zod select schemas ────────────────────────────────────────────────────────

export const selectPostSchema = createSelectSchema(posts);
export const selectAiMetadataSchema = createSelectSchema(aiMetadata);

export type Post = z.infer<typeof selectPostSchema>;
export type AiMetadata = z.infer<typeof selectAiMetadataSchema>;

// ── Queries ───────────────────────────────────────────────────────────────────

export async function listPosts(db: AppDB) {
  return db
    .select({
      uid: posts.uid,
      title: posts.title,
      aiSummary: posts.aiSummary,
      aiTags: posts.aiTags,
      createdAt: posts.createdAt,
    })
    .from(posts)
    .orderBy(desc(posts.createdAt))
    .all();
}

export async function getPost(db: AppDB, uid: string) {
  return db.select().from(posts).where(eq(posts.uid, uid)).get();
}

export async function getLatestAiMetadata(db: AppDB, postUid: string) {
  return db
    .select()
    .from(aiMetadata)
    .where(eq(aiMetadata.postUid, postUid))
    .orderBy(desc(aiMetadata.createdAt))
    .limit(1)
    .get();
}
