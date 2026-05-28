import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDbFromBinding } from "./db";
import * as schema from "./db/schema";

// Called per-request — D1 bindings are request-scoped in Cloudflare Workers
export function createAuth(d1: D1Database) {
  const db = getDbFromBinding(d1);
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: { enabled: true },
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID ?? "",
        clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      },
    },
    trustedOrigins: [process.env.BETTER_AUTH_URL ?? "http://localhost:5173"],
  });
}
