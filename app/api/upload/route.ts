import { env } from "cloudflare:workers";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

export async function GET() {
  const objects = await env.UPLOADS.list();
  const files = await Promise.all(
    objects.objects.map(async (obj) => {
      const head = await env.UPLOADS.head(obj.key);
      return {
        key: obj.key,
        size: head?.size ?? obj.size,
        uploaded: head?.uploaded ?? obj.uploaded,
        etag: head?.etag ?? obj.etag,
        type: head?.httpMetadata?.contentType ?? "application/octet-stream",
      };
    })
  );

  return NextResponse.json({ count: files.length, files });
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "no file provided" }, { status: 400 });
  }

  const key = `${Date.now()}-${file.name}`;
  const buffer = await file.arrayBuffer();

  await env.UPLOADS.put(key, buffer, {
    httpMetadata: { contentType: file.type },
    customMetadata: { originalName: file.name },
  });

  return NextResponse.json({
    key,
    name: file.name,
    size: file.size,
    type: file.type,
    url: `/api/upload/${key}`,
  }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { key } = await request.json() as { key?: string };
  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }

  await env.UPLOADS.delete(key);
  return NextResponse.json({ deleted: key });
}
