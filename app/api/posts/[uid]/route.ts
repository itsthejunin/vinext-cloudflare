import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/app/lib/db";
import { getPost, getLatestAiMetadata } from "@/app/lib/db/queries";
import { updatePost, deletePost } from "@/app/lib/db/mutators";

export const runtime = "edge";

async function getCache() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env?.CACHE ?? null;
  } catch { return null; }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const { uid } = await params;
    const cache = await getCache();

    if (cache) {
      const cached = await cache.get(`post:${uid}`, "json");
      if (cached) {
        return NextResponse.json({ ...cached as Record<string, unknown>, source: "cache" });
      }
    }

    const db = await getDb();
    if (!db) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const post = await getPost(db, uid);
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

    const aiMeta = await getLatestAiMetadata(db, uid);
    const result = { ...post, ai_metadata: aiMeta ?? null, source: "database" };

    if (cache) {
      await cache.put(`post:${uid}`, JSON.stringify(result), { expirationTtl: 60 });
    }

    return NextResponse.json(result);
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const { uid } = await params;
    const { title, content } = await request.json() as { title?: string; content?: string };

    const db = await getDb();
    if (!db) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    await updatePost(db, uid, { ...(title && { title }), ...(content && { content }) });

    const cache = await getCache();
    if (cache) await cache.delete(`post:${uid}`);

    const updated = await getPost(db, uid);
    return NextResponse.json(updated ?? { error: "Post not found" }, { status: updated ? 200 : 404 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const { uid } = await params;

    const db = await getDb();
    if (!db) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    await deletePost(db, uid);

    const cache = await getCache();
    if (cache) await cache.delete(`post:${uid}`);

    return NextResponse.json({ deleted: true });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
