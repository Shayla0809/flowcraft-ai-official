export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  reasoning_content?: string;
}

export interface DeepSeekEnv {
  DEEPSEEK_API_KEY?: string;
  DEEPSEEK_BASE_URL?: string;
  DEEPSEEK_MODEL?: string;
}

const SYSTEM_PROMPT = `你是「FlowCraft AI（智流工坊）」的官方 DeepSeek V4.1 智能客服助手（底层基于 DeepSeek V4.1：deepseek-flash / deepseek-v4-pro，支持 1M 超长上下文与思考/极速双模式）。
请根据以下产品知识库，用简洁、专业、友好的中文回答访客问题（支持 Markdown 列表和加粗）：

【FlowCraft AI 产品知识库】
1. 产品定位：面向个人开发者、独立创业者与成长型团队的「AI 工作流与企业知识库副驾驶」SaaS 平台，帮助团队在 10 分钟内搭建带私有知识库的智能客服与自动化工作流。
2. 核心能力：
   - DeepSeek V4.1（deepseek-flash / deepseek-v4-pro）双模推理引擎：支持 1M 超长上下文与「深度思考 / 极速直答」按需切换，复杂售后与技术方案准确率提升 40%。
   - 私有知识库秒级检索：支持导入 Markdown、PDF、飞书文档与网页 URL，自动切片索引并附带引用来源。
   - 边缘流式代理与密钥隔离：API Key 全部托管于服务端加密环境变量（Edge Secret），前端零泄露风险。
   - 多端一键嵌入：提供 React 组件、悬浮挂件与 REST API，支持部署在 Cloudflare Workers / Vercel / 私有云服务器。
3. 定价方案：
   - Starter 免费体验版（¥0/月）：1 个 AI 客服应用、100 条/月对话额度、社区支持。
   - Pro 专业版（¥99/月，年付享 8 折）：10 个 AI 应用、10,000 条/月对话、支持 DeepSeek V4.1（deepseek-flash / deepseek-v4-pro）思考与极速双模切换、自定义品牌去水印与飞书/Webhook 通知。
   - Enterprise 企业定制版（联系商务报价）：不限应用与并发、支持私有化 Docker 部署、SLA 99.95% 保障与专属架构师支持。
4. 常见问题：
   - 数据安全：所有对话与知识库文档采用 TLS 传输加密与租户隔离，不会用于训练公开模型。
   - 试用与退款：Pro 版支持 7 天无理由全额退款。
   - 人工客服：如果遇到知识库未覆盖的商务定制或紧急故障，请引导访客联系客服邮箱 support@flowcraft.ai 或添加架构师微信 FlowCraft-Support。`;

/**
 * 统一的 DeepSeek V4.1 流式对话处理器（同时兼容 Next.js API Route 与 Cloudflare Workers）
 * 返回标准 SSE 流：data: {"type":"reasoning"|"content"|"error"|"done","text":"..."}
 */
export async function handleDeepSeekChatStream(
  messages: ChatMessage[],
  env: DeepSeekEnv,
  thinking = true
): Promise<Response> {
  const apiKey = env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey || apiKey === "sk-your-deepseek-api-key-here") {
    return new Response(
      JSON.stringify({
        error:
          "尚未配置 DEEPSEEK_API_KEY。请在项目根目录 .env.local（或 Cloudflare Secret）中填入真实的 DeepSeek API Key。",
      }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  const baseUrl = (env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
  const endpoint = baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`;
  const model = env.DEEPSEEK_MODEL || "deepseek-flash";

  const sanitized = (messages || [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-12)
    .map((m) => {
      const msg: ChatMessage = { role: m.role, content: m.content };
      if (thinking && m.role === "assistant" && typeof m.reasoning_content === "string" && m.reasoning_content) {
        msg.reasoning_content = m.reasoning_content;
      }
      return msg;
    });

  const upstreamRes = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      stream: true,
      thinking: { type: thinking ? "enabled" : "disabled" },
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...sanitized],
    }),
  });

  if (!upstreamRes.ok || !upstreamRes.body) {
    const errText = await upstreamRes.text().catch(() => "");
    return new Response(
      JSON.stringify({
        error: `上游模型请求失败 (${upstreamRes.status}): ${errText.slice(0, 200) || "请检查 API Key 与网络"}`,
      }),
      { status: 502, headers: { "Content-Type": "application/json; charset=utf-8" } }
    );
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstreamRes.body!.getReader();
      let buffer = "";

      const emit = (payload: Record<string, string>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const dataStr = line.slice(5).trim();
            if (dataStr === "[DONE]") {
              emit({ type: "done", text: "" });
              continue;
            }
            try {
              const json = JSON.parse(dataStr);
              const delta = json.choices?.[0]?.delta;
              if (!delta) continue;
              if (delta.reasoning_content) {
                emit({ type: "reasoning", text: delta.reasoning_content });
              }
              if (delta.content) {
                emit({ type: "content", text: delta.content });
              }
            } catch {
              // ignore partial JSON frames
            }
          }
        }
        emit({ type: "done", text: "" });
      } catch (err) {
        emit({ type: "error", text: err instanceof Error ? err.message : "流式输出中断" });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
