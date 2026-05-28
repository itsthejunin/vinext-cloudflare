import Link from "next/link";
import { notFound } from "next/navigation";

async function getEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export default async function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = Number(id);

  const env = await getEnv();
  const db = env?.DB ?? null;
  const cache = env?.CACHE ?? null;

  if (!db || !cache) {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6">
        <Link href="/d1" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; Back to posts</Link>
        <div className="max-w-3xl mx-auto bg-gray-900 rounded-lg p-8 border border-gray-800 text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold mb-2">Bindings not configured</h1>
          <p className="text-gray-400">Configure D1/KV in wrangler.jsonc for local dev.</p>
        </div>
      </div>
    );
  }

  let post: Record<string, unknown>;
  let aiMeta: Record<string, unknown> | null = null;
  let source = "database";

  try {
    const cached = await cache.get(`post:${postId}`, "json");
    if (cached) {
      post = cached as Record<string, unknown>;
      source = "cache";
      aiMeta = (post.ai_metadata as Record<string, unknown>) ?? null;
    } else {
      const row = await db.prepare("SELECT * FROM posts WHERE id = ?").bind(postId).first<Record<string, unknown>>();
      if (!row) notFound();
      post = row;

      aiMeta = await db.prepare(
        "SELECT * FROM ai_metadata WHERE post_id = ? ORDER BY created_at DESC LIMIT 1"
      ).bind(postId).first<Record<string, unknown>>() ?? null;

      await cache.put(`post:${postId}`, JSON.stringify({ ...post, ai_metadata: aiMeta }), {
        expirationTtl: 60,
      });
    }
  } catch {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6">
        <Link href="/d1" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; Back to posts</Link>
        <div className="max-w-3xl mx-auto bg-gray-900 rounded-lg p-8 border border-gray-800 text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold mb-2">Database error</h1>
          <p className="text-gray-400">Run D1 migrations to create tables.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/d1" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; Back to posts</Link>

      <article className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded">{source}</span>
          <span className="text-xs text-gray-500">{post.created_at as string}</span>
        </div>
        <h1 className="text-4xl font-bold mb-6">{post.title as string}</h1>

        <div className="whitespace-pre-wrap text-gray-300 mb-8">
          {post.content as string}
        </div>

        {aiMeta && (
          <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
            <h2 className="text-xl font-semibold mb-4">🤖 AI Processing</h2>

            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-400 mb-1">Summary</h3>
              <p className="text-gray-200">{aiMeta.summary as string}</p>
            </div>

            {aiMeta.tags && (
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-400 mb-1">Suggested Tags</h3>
                <div className="flex gap-2 flex-wrap">
                  {String(aiMeta.tags).split(",").map((tag: string) => (
                    <span key={tag.trim()} className="bg-blue-900/50 text-blue-300 px-3 py-1 rounded text-sm">
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-gray-500">Model: {aiMeta.model as string}</p>
          </div>
        )}
      </article>
    </div>
  );
}
