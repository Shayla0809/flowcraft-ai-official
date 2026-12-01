"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  CalendarCheck,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  difyMessageId?: string;
  feedback?: "like" | "dislike" | null;
  showLeadPrompt?: boolean;
  isStreaming?: boolean;
}

const QUICK_QUESTIONS = [
  "Pro 版多少钱？年付有优惠吗？",
  "支持私有化部署和数据安全吗？",
  "我想了解企业定制版报价和演示预约",
];

const HIGH_INTENT_RE = /(企业版|企业定制|私有化|报价|定制|预约|演示|买|采购|发票|联系人工)/;

function formatSimpleMarkdown(text: string) {
  return text.split("\n").map((line, idx) => {
    const html = line
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="bg-zinc-800 px-1 py-0.5 rounded text-indigo-300 text-xs">$1</code>');
    if (/^\s*[-*]\s+/.test(line)) {
      return (
        <li
          key={idx}
          className="ml-4 list-disc leading-relaxed"
          dangerouslySetInnerHTML={{ __html: html.replace(/^\s*[-*]\s+/, "") }}
        />
      );
    }
    return (
      <p
        key={idx}
        className={line.trim() === "" ? "h-2" : "leading-relaxed"}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });
}

export default function ChatWidget({
  externalOpen,
  onExternalOpenHandled,
  onOpenLeadModal,
}: {
  externalOpen?: boolean;
  onExternalOpenHandled?: () => void;
  onOpenLeadModal?: (plan?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [userId, setUserId] = useState("flowcraft-visitor");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "您好！欢迎来到 **FlowCraft AI 智流工坊**。\n我是您的专属 AI 产品顾问，您可以向我咨询产品功能、套餐定价、私有化交付或预约演示：",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedUid = localStorage.getItem("flowcraft_uid");
    if (savedUid) {
      setUserId(savedUid);
    } else {
      const uid = `visitor-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("flowcraft_uid", uid);
      setUserId(uid);
    }
  }, []);

  useEffect(() => {
    if (externalOpen) {
      setOpen(true);
      onExternalOpenHandled?.();
    }
  }, [externalOpen, onExternalOpenHandled]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function handleFeedback(msgId: string, difyMessageId: string | undefined, rating: "like" | "dislike") {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, feedback: rating } : m))
    );
    if (!difyMessageId) return;
    fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: difyMessageId, rating, userId }),
    }).catch(() => {});
  }

  async function sendMessage(textToSend?: string) {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const isHighIntent = HIGH_INTENT_RE.test(query);

    const userMsg: UiMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: query,
    };
    const assistantId = `a-${Date.now()}`;
    const assistantPlaceholder: UiMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      showLeadPrompt: isHighIntent,
      isStreaming: true,
    };

    const nextHistory = [...messages, userMsg];
    setMessages([...nextHistory, assistantPlaceholder]);
    if (!textToSend) setInput("");
    setLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== "welcome")
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          conversationId,
          userId,
          thinking: false,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `请求失败 (${res.status})`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("浏览器不支持流式读取");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          try {
            const payload = JSON.parse(line.slice(5).trim());
            if (payload.type === "content") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + payload.text } : m
                )
              );
            } else if (payload.type === "dify_end") {
              if (payload.conversationId) setConversationId(payload.conversationId);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, difyMessageId: payload.messageId } : m
                )
              );
            } else if (payload.type === "error") {
              throw new Error(payload.text);
            }
          } catch (innerErr) {
            if (innerErr instanceof Error && !innerErr.message.includes("JSON")) {
              throw innerErr;
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "发生未知错误";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: `⚠️ 暂时无法连接客服系统，请稍后再试或直接点击左下角「预约演示」联系人工顾问。（${msg}）`,
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, isStreaming: false } : m))
      );
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl shadow-indigo-500/40 ring-1 ring-white/20 hover:bg-indigo-500 transition-all hover:scale-105 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-300" />
          <span>AI 在线客服</span>
          <MessageSquare className="w-4 h-4" />
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] sm:w-[410px] h-[590px] max-h-[84vh] rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl shadow-black/70 flex flex-col overflow-hidden">
          {/* 顶部栏 */}
          <div className="px-4 py-3 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  FlowCraft 在线顾问
                  <span className="w-2 h-2 rounded-full bg-emerald-400" title="在线" />
                </h3>
                <p className="text-[11px] text-zinc-400">官方智能助手 · 7×24 实时响应</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setConversationId("");
                  setMessages((prev) => [prev[0]]);
                }}
                title="新建会话"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                title="收起"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 消息列表 */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${
                    m.role === "user"
                      ? "bg-indigo-600 text-white rounded-br-sm"
                      : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-sm space-y-2.5"
                  }`}
                >
                  {m.role === "user" ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                  ) : (
                    <div className="space-y-1">
                      {m.content ? (
                        formatSimpleMarkdown(m.content)
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                          正在为您查询...
                        </span>
                      )}
                    </div>
                  )}

                  {/* 高意向客户留资转化卡片 */}
                  {m.role === "assistant" && !m.isStreaming && m.showLeadPrompt && (
                    <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-2.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-indigo-200">
                        需要专属报价单或架构师 1 对 1 演示？
                      </span>
                      <button
                        onClick={() => onOpenLeadModal?.("Enterprise 企业定制版")}
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarCheck className="w-3 h-3" />
                        立即预约
                      </button>
                    </div>
                  )}

                  {/* 对话评价 */}
                  {m.role === "assistant" && !m.isStreaming && m.id !== "welcome" && m.content && (
                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-zinc-800/70 text-[11px] text-zinc-500">
                      <span className="mr-auto text-[10px]">回复是否有帮助？</span>
                      <button
                        onClick={() => handleFeedback(m.id, m.difyMessageId, "like")}
                        className={`p-1 rounded hover:bg-zinc-800 cursor-pointer ${
                          m.feedback === "like" ? "text-emerald-400" : "text-zinc-500"
                        }`}
                        title="有帮助"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleFeedback(m.id, m.difyMessageId, "dislike")}
                        className={`p-1 rounded hover:bg-zinc-800 cursor-pointer ${
                          m.feedback === "dislike" ? "text-rose-400" : "text-zinc-500"
                        }`}
                        title="需改进"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="pt-1 flex flex-col gap-2">
                <p className="text-[11px] text-zinc-500 font-medium">您可以直接这样问我：</p>
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="text-left text-xs px-3 py-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="px-3 pt-2 bg-zinc-900/80 border-t border-zinc-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenLeadModal?.("Enterprise 企业定制版")}
              className="text-[11px] text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1 font-medium cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              预约架构师 1 对 1 演示
            </button>
            <span className="text-[10px] text-zinc-500">人工支持：support@flowcraft.ai</span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-zinc-900/80 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="输入您的问题，例如：Pro 版多少钱？"
              className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
