"use server";

export async function getStats() {
  try {
    const mod = await import("cloudflare:workers");
    const env = (mod as any).env ?? {};

    const [postCount, cacheKeys, uploads] = await Promise.all([
      env.DB
        ? env.DB.prepare("SELECT COUNT(*) as count FROM posts").first<{ count: number }>()
        : Promise.resolve({ count: 0 }),
      env.CACHE
        ? env.CACHE.list().then((r: { keys: unknown[] }) => r.keys.length)
        : Promise.resolve(0),
      env.UPLOADS
        ? env.UPLOADS.list().then((r: { objects: unknown[] }) => r.objects.length)
        : Promise.resolve(0),
    ]);

    return {
      posts: postCount?.count ?? 0,
      cacheKeys,
      uploads,
      ai: "Online",
      workflows: 0,
    };
  } catch {
    return { posts: 0, cacheKeys: 0, uploads: 0, ai: "Online", workflows: 0 };
  }
}
