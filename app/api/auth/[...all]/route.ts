export const runtime = "edge";

async function getCfEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

async function handle(request: Request) {
  const env = await getCfEnv();
  
  // Debug logs
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  console.log("[Auth Debug] Origin:", origin);
  console.log("[Auth Debug] Host:", host);
  console.log("[Auth Debug] BETTER_AUTH_URL:", env?.BETTER_AUTH_URL);

  if (!env?.DB) return new Response("DB unavailable", { status: 503 });
  const { createAuth } = await import("@/lib/auth");
  return createAuth(env).handler(request);
}

export { handle as GET, handle as POST };
