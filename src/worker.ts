import { handleDeepSeekChatStream, type ChatMessage, type DeepSeekEnv } from "./lib/deepseek";

interface WorkerEnv extends DeepSeekEnv {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = (await request.json()) as { messages?: ChatMessage[]; thinking?: boolean };
        return await handleDeepSeekChatStream(body.messages || [], env, body.thinking ?? true);
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : "请求体格式错误" }),
          { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
