import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

async function cf() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export async function GET() {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ count: 0, workflows: [] });

    const list = await env.CACHE.list({ prefix: "workflow:" });
    const workflows = await Promise.all(
      list.keys.map(async (key: { name: string }) => {
        const raw = await env.CACHE.get(key.name, "json");
        return { key: key.name, ...(raw as Record<string, unknown>) };
      })
    );
    return NextResponse.json({ count: workflows.length, workflows });
  } catch { return NextResponse.json({ count: 0, workflows: [] }); }
}

export async function POST(request: NextRequest) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { postUid } = await request.json() as { postUid?: string };
    if (!postUid) {
      return NextResponse.json({ error: "postUid is required" }, { status: 400 });
    }

    const post = await env.DB.prepare("SELECT uid FROM posts WHERE uid = ?")
      .bind(postUid).first();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const instance = await env.CONTENT_WORKFLOW.create({ postUid });

    await env.CACHE.put(`workflow:${postUid}`, JSON.stringify({
      workflowId: instance.id,
      status: "running",
      postUid,
      createdAt: new Date().toISOString(),
    }), { expirationTtl: 86400 });

    return NextResponse.json({
      workflowId: instance.id,
      postUid,
      status: "running",
    }, { status: 201 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
