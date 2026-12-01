import { handleDeepSeekChatStream, type ChatMessage } from "@/lib/deepseek";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { messages?: ChatMessage[]; thinking?: boolean };
    return await handleDeepSeekChatStream(
      body.messages || [],
      {
        DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
        DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL,
        DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL,
      },
      body.thinking ?? true
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "请求解析失败" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }
}
