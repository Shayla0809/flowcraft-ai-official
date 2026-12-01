import { handleLeadSubmit, type LeadPayload } from "@/lib/lead";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as LeadPayload;
    return await handleLeadSubmit(body, {
      N8N_LEAD_WEBHOOK_URL: process.env.N8N_LEAD_WEBHOOK_URL,
      FEISHU_LEAD_WEBHOOK_URL: process.env.FEISHU_LEAD_WEBHOOK_URL,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "线索提交失败" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }
}
