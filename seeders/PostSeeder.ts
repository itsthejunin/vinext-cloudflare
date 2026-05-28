import { faker } from "@faker-js/faker";
import { posts } from "../app/lib/db/schema";
import type { Seeder, AppSeedDb, SeederOptions } from "./_base";

export class PostSeeder implements Seeder {
  readonly name = "PostSeeder";
  readonly description = "Fills the posts table with realistic fake content";

  run(db: AppSeedDb, { count, seed }: SeederOptions) {
    if (seed !== undefined) faker.seed(seed);

    const data = Array.from({ length: count }, () => {
      const createdAt = faker.date.recent({ days: 60 });
      const updatedAt = faker.date.between({ from: createdAt, to: new Date() });
      const hasAi = faker.datatype.boolean({ probability: 0.65 });

      return {
        uid: crypto.randomUUID(),
        title: faker.lorem.sentence({ min: 4, max: 10 }).replace(/\.$/, ""),
        content: faker.lorem.paragraphs({ min: 2, max: 5 }, "\n\n"),
        aiSummary: hasAi ? faker.lorem.sentences({ min: 1, max: 3 }) : null,
        aiTags: hasAi
          ? Array.from(
              { length: faker.number.int({ min: 2, max: 5 }) },
              () => faker.word.noun()
            ).join(", ")
          : null,
        createdAt: createdAt.toISOString().slice(0, 19).replace("T", " "),
        updatedAt: updatedAt.toISOString().slice(0, 19).replace("T", " "),
      };
    });

    db.insert(posts).values(data).run();
  }
}
