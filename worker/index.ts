import { WorkflowEntrypoint } from "cloudflare:workers";
import { handleImageOptimization } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
  DB: D1Database;
  CACHE: KVNamespace;
  UPLOADS: R2Bucket;
  TASK_QUEUE: Queue;
  AI: Ai;
  CONTENT_WORKFLOW: Workflow;
}

type PostMessage = {
  type: "process-post";
  payload: { postUid: string };
};

export class ContentProcessor extends WorkflowEntrypoint {
  async run(event: { payload: { postUid: string } }, step: WorkflowStep) {
    const { postUid } = event.payload;
    const env = this.env as Env;

    const summary = await step.do("generate-summary", async () => {
      const post = await env.DB.prepare("SELECT title, content FROM posts WHERE uid = ?")
        .bind(postUid).first<{ title: string; content: string }>();
      if (!post) throw new Error(`Post ${postUid} not found`);

      const text = `Title: ${post.title}\n\n${post.content.slice(0, 2000)}`;
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        prompt: `Summarize the following content in 2-3 sentences:\n\n${text}`,
      });
      const response = (result as { response?: string }).response ?? "";
      return response.trim();
    });

    const tags = await step.do("suggest-tags", async () => {
      const post = await env.DB.prepare("SELECT title, content FROM posts WHERE uid = ?")
        .bind(postUid).first<{ title: string; content: string }>();
      if (!post) throw new Error(`Post ${postUid} not found`);

      const text = `${post.title}\n\n${post.content.slice(0, 1000)}`;
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        prompt: `Suggest 3-5 comma-separated tags for this content:\n\n${text}\n\nTags:`,
      });
      const response = (result as { response?: string }).response ?? "";
      return response.trim();
    });

    await step.do("cache-post", async () => {
      const post = await env.DB.prepare("SELECT * FROM posts WHERE uid = ?")
        .bind(postUid).first();
      if (post) {
        await env.CACHE.put(`post:${postUid}`, JSON.stringify({ ...post, ai_summary: summary, ai_tags: tags }), {
          expirationTtl: 300,
        });
      }
    });

    await step.do("update-metadata", async () => {
      const metaUid = crypto.randomUUID();

      await env.DB.prepare("UPDATE posts SET ai_summary = ?, ai_tags = ?, updated_at = datetime('now') WHERE uid = ?")
        .bind(summary, tags, postUid).run();

      await env.DB.prepare(
        "INSERT INTO ai_metadata (uid, post_uid, model, summary, tags) VALUES (?, ?, ?, ?, ?)"
      ).bind(metaUid, postUid, "@cf/meta/llama-3.1-8b-instruct", summary, tags).run();
    });

    return { postUid, summary, tags, status: "completed" };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      });
    }

    return handler.fetch(request);
  },

  async queue(batch: MessageBatch<PostMessage>, env: Env) {
    for (const msg of batch.messages) {
      const { type, payload } = msg.body;

      if (type === "process-post" && payload.postUid) {
        try {
          const instance = await env.CONTENT_WORKFLOW.create(payload);
          await env.CACHE.put(`workflow:${payload.postUid}`, JSON.stringify({
            workflowId: instance.id,
            status: "running",
            postUid: payload.postUid,
            createdAt: new Date().toISOString(),
          }), { expirationTtl: 86400 });
          msg.ack();
        } catch (err) {
          console.error("Workflow failed:", err);
          msg.retry();
        }
      }
    }
  },
};
