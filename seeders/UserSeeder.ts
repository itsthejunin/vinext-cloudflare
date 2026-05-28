import { faker } from "@faker-js/faker";
import { user } from "../app/lib/db/schema";
import type { Seeder, AppSeedDb, SeederOptions } from "./_base";

export class UserSeeder implements Seeder {
  readonly name = "UserSeeder";
  readonly description = "Fills the user table with fake accounts (no passwords — auth-only rows)";

  run(db: AppSeedDb, { count, seed }: SeederOptions) {
    if (seed !== undefined) faker.seed(seed);

    // Predictable admin user — useful for manual testing
    const adminNow = new Date();
    try {
      db.insert(user)
        .values({
          id: "admin-seed-001",
          name: "Admin",
          email: "admin@example.com",
          emailVerified: true,
          image: null,
          createdAt: adminNow,
          updatedAt: adminNow,
        })
        .run();
    } catch {
      // Already exists — skip silently
    }

    // Random users
    const insertedEmails = new Set<string>();
    let inserted = 0;

    for (let i = 0; i < count; i++) {
      const email = faker.internet.email().toLowerCase();
      if (insertedEmails.has(email)) continue;
      insertedEmails.add(email);

      const createdAt = faker.date.recent({ days: 90 });
      try {
        db.insert(user)
          .values({
            id: crypto.randomUUID(),
            name: faker.person.fullName(),
            email,
            emailVerified: faker.datatype.boolean({ probability: 0.8 }),
            image: faker.helpers.maybe(() => faker.image.avatarGitHub(), {
              probability: 0.4,
            }) ?? null,
            createdAt,
            updatedAt: faker.date.between({ from: createdAt, to: new Date() }),
          })
          .run();
        inserted++;
      } catch {
        // Duplicate email race — skip
      }
    }

    // Return inserted count for the CLI to display
    return inserted + 1; // +1 for admin
  }
}
