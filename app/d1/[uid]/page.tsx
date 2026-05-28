import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { detectLanguage, getTranslations } from "../../../lib/i18n-server";

async function getEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export default async function PostDetail({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  const cookieStore = await cookies();
  const lang = detectLanguage(cookieStore.get("lang")?.value);
  const t = getTranslations(lang);

  const env = await getEnv();
  const db = env?.DB ?? null;
  const cache = env?.CACHE ?? null;

  if (!db || !cache) {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6">
        <Link href="/d1" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.backToPosts")}</Link>
        <div className="max-w-3xl mx-auto bg-gray-900 rounded-lg p-8 border border-gray-800 text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold mb-2">{t("d1.bindingsError")}</h1>
          <p className="text-gray-400">{t("d1.bindingsErrorDesc")}</p>
        </div>
      </div>
    );
  }

  let post: Record<string, unknown>;
  let aiMeta: Record<string, unknown> | null = null;
  let source = "database";

  try {
    const cached = await cache.get(`post:${uid}`, "json");
    if (cached) {
      post = cached as Record<string, unknown>;
      source = "cache";
      aiMeta = (post.ai_metadata as Record<string, unknown>) ?? null;
    } else {
      const row = await db.prepare("SELECT * FROM posts WHERE uid = ?").bind(uid).first<Record<string, unknown>>();
      if (!row) notFound();
      post = row;

      aiMeta = await db.prepare(
        "SELECT * FROM ai_metadata WHERE post_uid = ? ORDER BY created_at DESC LIMIT 1"
      ).bind(uid).first<Record<string, unknown>>() ?? null;

      await cache.put(`post:${uid}`, JSON.stringify({ ...post, ai_metadata: aiMeta }), {
        expirationTtl: 60,
      });
    }
  } catch {
    return (
      <div className="min-h-screen bg-gray-950 text-white p-6">
        <Link href="/d1" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.backToPosts")}</Link>
        <div className="max-w-3xl mx-auto bg-gray-900 rounded-lg p-8 border border-gray-800 text-center">
          <div className="text-4xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold mb-2">{t("d1.dbError")}</h1>
          <p className="text-gray-400">{t("d1.dbErrorDesc")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/d1" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.backToPosts")}</Link>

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
            <h2 className="text-xl font-semibold mb-4">🤖 {t("d1.aiProcessing")}</h2>

            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-400 mb-1">{t("d1.summary")}</h3>
              <p className="text-gray-200">{aiMeta.summary as string}</p>
            </div>

            {aiMeta.tags && (
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-400 mb-1">{t("d1.suggestedTags")}</h3>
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
