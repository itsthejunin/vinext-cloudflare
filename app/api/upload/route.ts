import { NextRequest, NextResponse } from "next/server";
import { uploadSchema } from "@/app/lib/schemas/upload";

export const runtime = "edge";

async function getEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export async function GET() {
  const env = await getEnv();
  if (!env?.UPLOADS) return NextResponse.json({ count: 0, files: [] });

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
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    
    const validation = uploadSchema.safeParse({ file });

    if (!validation.success) {
      return NextResponse.json({ 
        error: "Validation failed", 
        details: validation.error.format() 
      }, { status: 400 });
    }

    const validatedFile = validation.data.file as File;
    const env = await getEnv();
    if (!env?.UPLOADS) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });

    const key = `${Date.now()}-${validatedFile.name}`;
    const buffer = await validatedFile.arrayBuffer();

    await env.UPLOADS.put(key, buffer, {
      httpMetadata: { contentType: validatedFile.type },
      customMetadata: { originalName: validatedFile.name },
    });

    return NextResponse.json({
      key,
      name: validatedFile.name,
      size: validatedFile.size,
      type: validatedFile.type,
      url: `/api/upload/${key}`,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { key } = await request.json() as { key?: string };
  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }

  const env = await getEnv();
  if (!env?.UPLOADS) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });

  await env.UPLOADS.delete(key);
  return NextResponse.json({ deleted: key });
}

