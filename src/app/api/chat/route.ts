import { handleEnterpriseChatStream } from "@/lib/dify";
import type { ChatMessage } from "@/lib/deepseek";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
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
      {
        DIFY_API_KEY: process.env.DIFY_API_KEY,
        DIFY_BASE_URL: process.env.DIFY_BASE_URL,
        DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
        DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL,
        DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL,
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "请求解析失败" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }
}
