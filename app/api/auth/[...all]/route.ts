export const runtime = "edge";

async function getCfEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

async function handle(request: Request) {
  const env = await getCfEnv();
  if (!env?.DB) return new Response("DB unavailable", { status: 503 });
  const { createAuth } = await import("@/lib/auth");
  return createAuth(env.DB).handler(request);
}

export { handle as GET, handle as POST };
