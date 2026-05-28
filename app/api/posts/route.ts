import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

async function db() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env?.DB ?? null;
  } catch { return null; }
}

async function queue() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env?.TASK_QUEUE ?? null;
  } catch { return null; }
}

export async function GET() {
  try {
    const d = await db();
    if (!d) return NextResponse.json([]);
    const { results } = await d.prepare(
      "SELECT id, title, ai_summary, ai_tags, created_at FROM posts ORDER BY created_at DESC"
    ).all();
    return NextResponse.json(results);
  } catch { return NextResponse.json([]); }
}

export async function POST(request: NextRequest) {
  try {
    const { title, content } = await request.json() as { title?: string; content?: string };
    if (!title || !content) {
      return NextResponse.json({ error: "title and content are required" }, { status: 400 });
    }

    const d = await db();
    if (!d) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

    const { meta } = await d.prepare(
      "INSERT INTO posts (title, content) VALUES (?, ?)"
    ).bind(title, content).run();

    const postId = meta.last_row_id;

    const q = await queue();
    if (q) {
      await q.send({
        type: "process-post",
        payload: { postId: Number(postId) },
      });
    }

    return NextResponse.json({ id: Number(postId), title, content, status: "created", processing: true }, { status: 201 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
