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
    if (!env) return NextResponse.json({ count: 0, entries: [] });

    const keys: string[] = [];
    let cursor: string | undefined;
    do {
      const list = await env.CACHE.list({ cursor, limit: 100 });
      keys.push(...list.keys.map((k: { name: string }) => k.name));
      cursor = list.cursor;
    } while (cursor);

    const entries = [];
    for (const key of keys) {
      const metadata = await env.CACHE.getWithMetadata(key);
      entries.push({
        key,
        ttl: metadata.metadata ? (metadata.metadata as { expiration?: number }).expiration ?? null : null,
        exists: metadata.value !== null,
      });
    }

    return NextResponse.json({ count: entries.length, entries });
  } catch { return NextResponse.json({ count: 0, entries: [] }); }
}

export async function DELETE(request: NextRequest) {
  try {
    const env = await cf();
    if (!env) return NextResponse.json({ error: "bindings unavailable" }, { status: 503 });

    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");
    const prefix = searchParams.get("prefix");

    if (key) {
      await env.CACHE.delete(key);
      return NextResponse.json({ deleted: key });
    }

    if (prefix) {
      const list = await env.CACHE.list({ prefix });
      await Promise.all(list.keys.map((k: { name: string }) => env.CACHE.delete(k.name)));
      return NextResponse.json({ deleted: list.keys.length, prefix });
    }

    return NextResponse.json({ error: "provide ?key= or ?prefix=" }, { status: 400 });
  } catch { return NextResponse.json({ error: "service unavailable" }, { status: 503 }); }
}
