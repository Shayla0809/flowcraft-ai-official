import { handleDifyFeedback, handleEnterpriseChatStream, type EnterpriseChatEnv } from "./lib/dify";
import { handleLeadSubmit, type LeadEnv, type LeadPayload } from "./lib/lead";
import type { ChatMessage } from "./lib/deepseek";

interface WorkerEnv extends EnterpriseChatEnv, LeadEnv {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          messages?: ChatMessage[];
          conversationId?: string;
          userId?: string;
          thinking?: boolean;
        };
        return await handleEnterpriseChatStream(
          {
            messages: body.messages || [],
            conversationId: body.conversationId,
            userId: body.userId,
            thinking: body.thinking ?? true,
          },
          env
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : "请求体格式错误" }),
          { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }
    }

    if (url.pathname === "/api/feedback" && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          messageId?: string;
          rating?: "like" | "dislike" | null;
          userId?: string;
        };
        return await handleDifyFeedback(
          {
            messageId: body.messageId || "",
            rating: body.rating ?? null,
            userId: body.userId,
          },
          env
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : "反馈请求错误" }),
          { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }
    }

    if (url.pathname === "/api/lead" && request.method === "POST") {
      try {
        const body = (await request.json()) as LeadPayload;
        return await handleLeadSubmit(body, env);
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : "线索请求错误" }),
          { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
