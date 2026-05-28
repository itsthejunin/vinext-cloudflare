import { env } from "cloudflare:workers";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

export async function POST(request: NextRequest) {
  const { action, text } = await request.json() as { action?: string; text?: string };

  if (!text) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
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
}
