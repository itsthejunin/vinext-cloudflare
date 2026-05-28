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
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { id } = await params;
    const postId = Number(id);

    const cached = await env.CACHE.get(`post:${postId}`, "json");
    if (cached) {
      return NextResponse.json({ ...cached as Record<string, unknown>, source: "cache" });
    }

    const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?")
      .bind(postId).first();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const aiMeta = await env.DB.prepare(
      "SELECT * FROM ai_metadata WHERE post_id = ? ORDER BY created_at DESC LIMIT 1"
    ).bind(postId).first();

    const result = { ...post as Record<string, unknown>, ai_metadata: aiMeta, source: "database" };

    await env.CACHE.put(`post:${postId}`, JSON.stringify(result), { expirationTtl: 60 });

    return NextResponse.json(result);
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { id } = await params;
    const { title, content } = await request.json() as { title?: string; content?: string };

    await env.DB.prepare(
      "UPDATE posts SET title = COALESCE(?, title), content = COALESCE(?, content), updated_at = datetime('now') WHERE id = ?"
    ).bind(title ?? null, content ?? null, Number(id)).run();

    await env.CACHE.delete(`post:${id}`);

    const updated = await env.DB.prepare("SELECT * FROM posts WHERE id = ?")
      .bind(Number(id)).first();

    return NextResponse.json(updated ?? { error: "Post not found" }, { status: updated ? 200 : 404 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { id } = await params;
    const postId = Number(id);

    await env.DB.prepare("DELETE FROM posts WHERE id = ?").bind(postId).run();
    await env.CACHE.delete(`post:${id}`);

    return NextResponse.json({ deleted: true });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
