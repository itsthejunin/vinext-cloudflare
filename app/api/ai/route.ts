import { NextRequest, NextResponse } from "next/server";
import { aiFormSchema } from "@/lib/schemas/ai";

export const runtime = "edge";

async function getEnv() {
  try {
    const mod = await import("cloudflare:workers");
    return (mod as any).env ?? null;
  } catch { return null; }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = aiFormSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ 
        error: "Validation failed", 
        details: validation.error.format() 
      }, { status: 400 });
    }

    const { action, text } = validation.data;
    const env = await getEnv();

    if (!env?.AI) {
      return NextResponse.json({ error: "AI service unavailable" }, { status: 503 });
    }

    switch (action) {
      case "summarize": {
        const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          prompt: `Summarize the following text in 2-3 sentences:\n\n${text.slice(0, 3000)}`,
        });
        return NextResponse.json({
          action: "summarize",
          result: (result as { response?: string }).response ?? "",
          model: "@cf/meta/llama-3.1-8b-instruct",
        });
      }

      case "tags": {
        const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          prompt: `Suggest 3-5 comma-separated tags for this content:\n\n${text.slice(0, 2000)}\n\nTags:`,
        });
        return NextResponse.json({
          action: "tags",
          result: (result as { response?: string }).response ?? "",
          model: "@cf/meta/llama-3.1-8b-instruct",
        });
      }

      case "chat": {
        const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
          prompt: text.slice(0, 4000),
        });
        return NextResponse.json({
          action: "chat",
          result: (result as { response?: string }).response ?? "",
          model: "@cf/meta/llama-3.1-8b-instruct",
        });
      }

      default:
        return NextResponse.json({ error: `unknown action: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

