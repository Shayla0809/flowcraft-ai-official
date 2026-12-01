export interface LeadPayload {
  name: string;
  contact: string;
  company?: string;
  plan?: string;
  requirement?: string;
  source?: string;
}

export interface LeadEnv {
  N8N_LEAD_WEBHOOK_URL?: string;
  FEISHU_LEAD_WEBHOOK_URL?: string;
}

/**
 * 销售线索捕获与工作流自动分发（支持 n8n Webhook 与飞书群机器人 Webhook）
 */
export async function handleLeadSubmit(payload: LeadPayload, env: LeadEnv): Promise<Response> {
  const name = (payload.name || "").trim();
  const contact = (payload.contact || "").trim();
  if (!name || !contact) {
    return new Response(JSON.stringify({ error: "请填写您的称呼和联系方式（微信/邮箱/手机）" }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const ticketId = `LEAD-${Date.now().toString().slice(-6)}`;
  const record = {
    ticketId,
    name,
    contact,
    company: (payload.company || "未填写").trim(),
    plan: (payload.plan || "Enterprise 企业咨询").trim(),
    requirement: (payload.requirement || "预约产品演示与架构咨询").trim(),
    source: payload.source || "FlowCraft AI 官网",
    createdAt: new Date().toISOString(),
  };

  const dispatched: string[] = [];

  if (env.N8N_LEAD_WEBHOOK_URL?.trim()) {
    try {
      const r = await fetch(env.N8N_LEAD_WEBHOOK_URL.trim(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      if (r.ok) dispatched.push("n8n");
    } catch {
      // 不阻断主流程
    }
  }

  if (env.FEISHU_LEAD_WEBHOOK_URL?.trim()) {
    try {
      const r = await fetch(env.FEISHU_LEAD_WEBHOOK_URL.trim(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          msg_type: "text",
          content: {
            text: `🔔 新企业咨询线索 [${ticketId}]\n称呼：${record.name}\n公司：${record.company}\n意向套餐：${record.plan}\n联系方式：${record.contact}\n需求：${record.requirement}`,
          },
        }),
      });
      if (r.ok) dispatched.push("feishu");
    } catch {
      // 不阻断主流程
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      ticketId,
      dispatched: dispatched.length > 0 ? dispatched : ["edge-captured"],
      message: `已收到您的咨询需求（工单号 ${ticketId}），专属架构师将在 1 个工作日内通过 ${contact} 联系您！`,
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}
