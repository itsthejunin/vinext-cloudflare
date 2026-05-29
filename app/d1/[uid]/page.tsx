import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { detectLanguage, getTranslations } from "../../../lib/i18n-server";
import { getDb } from "@/app/lib/db";
import { getPost, getLatestAiMetadata } from "@/app/lib/db/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";
import { Separator } from "@/app/components/ui/separator";
import { Button } from "@/app/components/ui/button";

async function getCache() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env?.CACHE ?? null;
  } catch { return null; }
}

export default async function PostDetail({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  const cookieStore = await cookies();
  const lang = detectLanguage(cookieStore.get("lang")?.value);
  const t = getTranslations(lang);

  const db = await getDb();
  const cache = await getCache();

  if (!db) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Link href="/d1" className="text-primary hover:underline text-sm mb-4 inline-block">
          &larr; {t("nav.backToPosts")}
        </Link>
        <Card className="max-w-3xl mx-auto text-center">
          <CardContent className="py-12">
            <p className="text-2xl mb-4">⚠️</p>
            <h1 className="text-xl font-bold mb-2">{t("d1.bindingsError")}</h1>
            <p className="text-muted-foreground">{t("d1.bindingsErrorDesc")}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  let post: Record<string, unknown>;
  let aiMeta: Record<string, unknown> | null = null;
  let source = "database";

  try {
    if (cache) {
      const cached = await cache.get(`post:${uid}`, "json");
      if (cached) {
        post = cached as Record<string, unknown>;
        source = "cache";
        aiMeta = (post.ai_metadata as Record<string, unknown>) ?? null;
      } else {
        const row = await getPost(db, uid);
        if (!row) notFound();
        post = row as unknown as Record<string, unknown>;

        const meta = await getLatestAiMetadata(db, uid);
        aiMeta = meta as unknown as Record<string, unknown> ?? null;

        await cache.put(`post:${uid}`, JSON.stringify({ ...post, ai_metadata: aiMeta }), {
          expirationTtl: 60,
        });
      }
    } else {
      const row = await getPost(db, uid);
      if (!row) notFound();
      post = row as unknown as Record<string, unknown>;

      const meta = await getLatestAiMetadata(db, uid);
      aiMeta = meta as unknown as Record<string, unknown> ?? null;
    }
  } catch {
    return (
      <div className="min-h-screen bg-background p-6">
        <Link href="/d1" className="text-primary hover:underline text-sm mb-4 inline-block">
          &larr; {t("nav.backToPosts")}
        </Link>
        <Card className="max-w-3xl mx-auto text-center">
          <CardContent className="py-12">
            <p className="text-2xl mb-4">⚠️</p>
            <h1 className="text-xl font-bold mb-2">{t("d1.dbError")}</h1>
            <p className="text-muted-foreground">{t("d1.dbErrorDesc")}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <Link href="/d1" className="text-primary hover:underline text-sm mb-4 inline-block">
        &larr; {t("nav.backToPosts")}
      </Link>

      <article className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="outline">{source}</Badge>
          <span className="text-xs text-muted-foreground">{post.created_at as string}</span>
        </div>
        <h1 className="text-4xl font-bold mb-6">{post.title as string}</h1>

        <div className="whitespace-pre-wrap text-muted-foreground mb-8">
          {post.content as string}
        </div>

        {aiMeta && (
          <>
            <Separator className="mb-6" />
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("d1.aiProcessing")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-1">{t("d1.summary")}</h3>
                  <p className="text-foreground">{aiMeta.summary as string}</p>
                </div>

                {aiMeta.tags && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">{t("d1.suggestedTags")}</h3>
                    <div className="flex gap-2 flex-wrap">
                      {String(aiMeta.tags).split(",").map((tag: string) => (
                        <Badge key={tag.trim()} variant="secondary">{tag.trim()}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-xs text-muted-foreground">Model: {aiMeta.model as string}</p>
              </CardContent>
            </Card>
          </>
        )}

        <div className="mt-6">
          <Button asChild variant="outline">
            <Link href="/d1">&larr; {t("nav.backToPosts")}</Link>
          </Button>
        </div>
      </article>
    </div>
  );
}
