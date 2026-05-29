import { WorkflowEntrypoint } from "cloudflare:workers";
import { handleImageOptimization } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { getDbFromBinding } from "../app/lib/db";
import { getPost } from "../app/lib/db/queries";
import { upsertAiMetadata } from "../app/lib/db/mutators";
import { routeAgentRequest } from "agents";
import { ReminderAgent } from "./reminder-agent";

export { ReminderAgent };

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
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
  ReminderAgent: DurableObjectNamespace;
}

type PostMessage = {
  type: "process-post";
  payload: { postUid: string };
};

export class ContentProcessor extends WorkflowEntrypoint {
  async run(event: { payload: { postUid: string } }, step: WorkflowStep) {
    const { postUid } = event.payload;
    const env = this.env as Env;
    const db = getDbFromBinding(env.DB);

    const summary = await step.do("generate-summary", async () => {
      const post = await getPost(db, postUid);
      if (!post) throw new Error(`Post ${postUid} not found`);

      const text = `Title: ${post.title}\n\n${post.content.slice(0, 2000)}`;
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        prompt: `Summarize the following content in 2-3 sentences:\n\n${text}`,
      });
      const response = (result as { response?: string }).response ?? "";
      return response.trim();
    });

    const tags = await step.do("suggest-tags", async () => {
      const post = await getPost(db, postUid);
      if (!post) throw new Error(`Post ${postUid} not found`);

      const text = `${post.title}\n\n${post.content.slice(0, 1000)}`;
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
        prompt: `Suggest 3-5 comma-separated tags for this content:\n\n${text}\n\nTags:`,
      });
      const response = (result as { response?: string }).response ?? "";
      return response.trim();
    });

    await step.do("cache-post", async () => {
      const post = await getPost(db, postUid);
      if (post) {
        await env.CACHE.put(
          `post:${postUid}`,
          JSON.stringify({ ...post, ai_summary: summary, ai_tags: tags }),
          { expirationTtl: 300 }
        );
      }
    });

    await step.do("update-metadata", async () => {
      await upsertAiMetadata(db, {
        postUid,
        model: "@cf/meta/llama-3.1-8b-instruct",
        summary,
        tags,
      });
    });

    return { postUid, summary, tags, status: "completed" };
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const agentResponse = await routeAgentRequest(request, env);
    if (agentResponse) return agentResponse;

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
