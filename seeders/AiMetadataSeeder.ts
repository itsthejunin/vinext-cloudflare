import { faker } from "@faker-js/faker";
import { eq } from "drizzle-orm";
import { aiMetadata, posts } from "../app/lib/db/schema";
import type { Seeder, AppSeedDb, SeederOptions } from "./_base";

const MODELS = [
  "@cf/meta/llama-3.1-8b-instruct",
  "@cf/meta/llama-3.2-3b-instruct",
  "@cf/mistral/mistral-7b-instruct-v0.2",
];

const SENTIMENTS = ["positive", "neutral", "negative", "mixed"] as const;

export class AiMetadataSeeder implements Seeder {
  readonly name = "AiMetadataSeeder";
  readonly description = "Adds AI metadata rows (summary/tags/sentiment) to ~70% of posts";

  run(db: AppSeedDb, { seed }: SeederOptions) {
    if (seed !== undefined) faker.seed(seed);

    const allPosts = db.select({ uid: posts.uid }).from(posts).all();

    if (allPosts.length === 0) {
      return;
    }

    const targets = faker.helpers.arrayElements(
      allPosts,
      Math.max(1, Math.round(allPosts.length * 0.7))
    );

    let inserted = 0;
    for (const post of targets) {
      try {
        const summary = faker.lorem.sentences({ min: 1, max: 3 });
        const tags = Array.from(
          { length: faker.number.int({ min: 2, max: 5 }) },
          () => faker.word.noun()
        ).join(", ");
        const createdAt = faker.date.recent({ days: 30 })
          .toISOString()
          .slice(0, 19)
          .replace("T", " ");

        db.insert(aiMetadata)
          .values({
            uid: crypto.randomUUID(),
            postUid: post.uid,
            model: faker.helpers.arrayElement(MODELS),
            summary,
            tags,
            sentiment: faker.helpers.arrayElement(SENTIMENTS),
            createdAt,
          })
          .run();

        // Sync back to post row
        db.update(posts)
          .set({ aiSummary: summary, aiTags: tags })
          .where(eq(posts.uid, post.uid))
          .run();

        inserted++;
      } catch {
        // Skip FK violations (post deleted mid-seed)
      }
    }

    return inserted;
  }
}
