import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

async function cf() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { uid } = await params;

    const cached = await env.CACHE.get(`post:${uid}`, "json");
    if (cached) {
      return NextResponse.json({ ...cached as Record<string, unknown>, source: "cache" });
    }

    const post = await env.DB.prepare("SELECT * FROM posts WHERE uid = ?")
      .bind(uid).first();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const aiMeta = await env.DB.prepare(
      "SELECT * FROM ai_metadata WHERE post_uid = ? ORDER BY created_at DESC LIMIT 1"
    ).bind(uid).first();

    const result = { ...post as Record<string, unknown>, ai_metadata: aiMeta, source: "database" };

    await env.CACHE.put(`post:${uid}`, JSON.stringify(result), { expirationTtl: 60 });

    return NextResponse.json(result);
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { uid } = await params;
    const { title, content } = await request.json() as { title?: string; content?: string };

    await env.DB.prepare(
      "UPDATE posts SET title = COALESCE(?, title), content = COALESCE(?, content), updated_at = datetime('now') WHERE uid = ?"
    ).bind(title ?? null, content ?? null, uid).run();

    await env.CACHE.delete(`post:${uid}`);

    const updated = await env.DB.prepare("SELECT * FROM posts WHERE uid = ?")
      .bind(uid).first();

    return NextResponse.json(updated ?? { error: "Post not found" }, { status: updated ? 200 : 404 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ uid: string }> }
) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { uid } = await params;

    await env.DB.prepare("DELETE FROM posts WHERE uid = ?").bind(uid).run();
    await env.CACHE.delete(`post:${uid}`);

    return NextResponse.json({ deleted: true });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
