import { handleDeepSeekChatStream, type ChatMessage, type DeepSeekEnv } from "./deepseek";

export interface EnterpriseChatEnv extends DeepSeekEnv {
  DIFY_API_KEY?: string;
  DIFY_BASE_URL?: string;
}

export interface DifyChatParams {
  messages: ChatMessage[];
  conversationId?: string;
  userId?: string;
  thinking?: boolean;
}

/**
 * 企业级双引擎对话网关：
 * 1. 优先走 Dify Chatflow（RAG 知识库检索 + 多轮记忆 + 引用溯源）
 * 2. 若未配置 DIFY_API_KEY 或 Dify 配额/网络异常，自动无缝降级至 DeepSeek V4.1 直连兜底
 */
export async function handleEnterpriseChatStream(
  params: DifyChatParams,
  env: EnterpriseChatEnv
): Promise<Response> {
  const difyKey = env.DIFY_API_KEY?.trim();
  const messages = params.messages || [];
  const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.content?.trim();

  if (!lastUserMsg) {
    return new Response(JSON.stringify({ error: "消息内容不能为空" }), {
      status: 400,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  // 未配置 Dify 时直接走 DeepSeek V4.1
  if (!difyKey) {
    return handleDeepSeekChatStream(messages, env, params.thinking ?? true);
  }

  const difyBase = (env.DIFY_BASE_URL || "https://api.dify.ai/v1").replace(/\/+$/, "");

  try {
    const difyRes = await fetch(`${difyBase}/chat-messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${difyKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: {},
        query: lastUserMsg,
        response_mode: "streaming",
        conversation_id: params.conversationId || "",
        user: params.userId || "flowcraft-web-visitor",
      }),
    });

    if (!difyRes.ok || !difyRes.body) {
      // Dify 异常或额度耗尽时自动降级到 DeepSeek V4.1
      return handleDeepSeekChatStream(messages, env, params.thinking ?? true);
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = difyRes.body!.getReader();
        let buffer = "";

        const emit = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        emit({ type: "meta", engine: "dify-rag" });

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
              if (!dataStr) continue;

              try {
                const evt = JSON.parse(dataStr);

                if (evt.event === "node_started" && evt.data?.title) {
                  emit({ type: "status", text: `正在执行工作流节点：${evt.data.title}...` });
                } else if (evt.event === "message" || evt.event === "agent_message") {
                  if (evt.answer) {
                    emit({ type: "content", text: evt.answer });
                  }
                } else if (evt.event === "message_end") {
                  const resources = Array.isArray(evt.metadata?.retriever_resources)
                    ? evt.metadata.retriever_resources.map((r: Record<string, unknown>) => ({
                        documentName: String(r.document_name || "企业知识库文档"),
                        score: typeof r.score === "number" ? Number(r.score.toFixed(2)) : null,
                        content: String(r.content || "").slice(0, 180),
                      }))
                    : [];
                  emit({
                    type: "dify_end",
                    conversationId: evt.conversation_id || "",
                    messageId: evt.message_id || "",
                    citations: resources,
                  });
                } else if (evt.event === "error") {
                  emit({ type: "error", text: evt.message || "Dify 工作流执行出错" });
                }
              } catch {
                // 忽略不完整的 JSON 分片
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
  } catch {
    // 网络故障时自动降级
    return handleDeepSeekChatStream(messages, env, params.thinking ?? true);
  }
}

export async function handleDifyFeedback(
  params: { messageId: string; rating: "like" | "dislike" | null; userId?: string },
  env: EnterpriseChatEnv
): Promise<Response> {
  const difyKey = env.DIFY_API_KEY?.trim();
  if (!difyKey || !params.messageId) {
    return new Response(JSON.stringify({ ok: true, localOnly: true }), {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const difyBase = (env.DIFY_BASE_URL || "https://api.dify.ai/v1").replace(/\/+$/, "");
  const res = await fetch(`${difyBase}/messages/${encodeURIComponent(params.messageId)}/feedbacks`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${difyKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      rating: params.rating,
      user: params.userId || "flowcraft-web-visitor",
    }),
  });

  const data = await res.json().catch(() => ({}));
  return new Response(JSON.stringify({ ok: res.ok, data }), {
    status: res.ok ? 200 : 502,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
