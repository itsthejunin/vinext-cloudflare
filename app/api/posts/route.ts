import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { listPosts } from "@/lib/db/queries";
import { createPost } from "@/lib/db/mutators";

export const runtime = "edge";

async function getQueue() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env?.TASK_QUEUE ?? null;
  } catch { return null; }
}

export async function GET() {
  try {
    const db = await getDb();
    if (!db) return NextResponse.json([]);
    const rows = await listPosts(db);
    return NextResponse.json(rows);
  } catch { return NextResponse.json([]); }
}

export async function POST(request: NextRequest) {
  try {
    const { title, content } = await request.json() as { title?: string; content?: string };
    if (!title || !content) {
      return NextResponse.json({ error: "title and content are required" }, { status: 400 });
    }

    const db = await getDb();
    if (!db) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

    const uid = await createPost(db, { title, content });

    const q = await getQueue();
    if (q) {
      await q.send({ type: "process-post", payload: { postUid: uid } });
    }

    return NextResponse.json({ uid, title, content, status: "created", processing: true }, { status: 201 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
