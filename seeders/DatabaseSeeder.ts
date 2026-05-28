import type { Seeder, AppSeedDb, SeederOptions } from "./_base";
import { UserSeeder } from "./UserSeeder";
import { PostSeeder } from "./PostSeeder";
import { AiMetadataSeeder } from "./AiMetadataSeeder";

/**
 * Root seeder — runs all seeders in the right dependency order.
 * This is what `bun run db:seed` runs by default.
 *
 * Add your new seeders here to include them in the default run.
 */
export class DatabaseSeeder implements Seeder {
  readonly name = "DatabaseSeeder";
  readonly description = "Runs all seeders in order (users → posts → ai_metadata)";

  async run(db: AppSeedDb, options: SeederOptions) {
    await new UserSeeder().run(db, options);
    await new PostSeeder().run(db, options);
    await new AiMetadataSeeder().run(db, options);
  }
}
