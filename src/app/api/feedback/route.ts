import { handleDifyFeedback } from "@/lib/dify";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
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
      {
        DIFY_API_KEY: process.env.DIFY_API_KEY,
        DIFY_BASE_URL: process.env.DIFY_BASE_URL,
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "反馈提交失败" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }
}
