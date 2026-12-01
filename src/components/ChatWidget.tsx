"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bot,
  CalendarCheck,
  ChevronDown,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";

interface Citation {
  documentName: string;
  score: number | null;
  content: string;
}

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning?: string;
  workflowStatus?: string;
  engine?: string;
  difyMessageId?: string;
  citations?: Citation[];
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
  const [thinkingMode, setThinkingMode] = useState(true);
  const [conversationId, setConversationId] = useState("");
  const [userId, setUserId] = useState("flowcraft-visitor");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "你好！我是 **FlowCraft AI** 企业智能客服（已接入 **Dify RAG 知识库工作流 + DeepSeek V4.1 容灾双引擎**）。\n你可以问我关于产品功能、定价方案、私有化交付或预约演示的问题：",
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
      reasoning: "",
      workflowStatus: "正在连接企业知识库工作流...",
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
        .map((m) => ({
          role: m.role,
          content: m.content,
          ...(m.role === "assistant" && m.reasoning ? { reasoning_content: m.reasoning } : {}),
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          conversationId,
          userId,
          thinking: thinkingMode,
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
            if (payload.type === "meta") {
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, engine: payload.engine } : m))
              );
            } else if (payload.type === "status") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, workflowStatus: payload.text } : m
                )
              );
            } else if (payload.type === "reasoning") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, reasoning: (m.reasoning || "") + payload.text }
                    : m
                )
              );
            } else if (payload.type === "content") {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: m.content + payload.text, workflowStatus: "" }
                    : m
                )
              );
            } else if (payload.type === "dify_end") {
              if (payload.conversationId) setConversationId(payload.conversationId);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        difyMessageId: payload.messageId,
                        citations: payload.citations || [],
                      }
                    : m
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
                content: `⚠️ **暂时无法回复**：${msg}`,
                workflowStatus: "",
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, isStreaming: false, workflowStatus: "" } : m
        )
      );
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 rounded-full bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl shadow-indigo-500/40 ring-1 ring-white/20 hover:bg-indigo-500 transition-all hover:scale-105 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-300" />
          <span>Dify RAG + V4.1 智能客服</span>
          <MessageSquare className="w-4 h-4" />
        </button>
      )}

      {open && (
        <div className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2.5rem)] sm:w-[420px] h-[610px] max-h-[84vh] rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl shadow-black/70 flex flex-col overflow-hidden">
          {/* 顶部栏 */}
          <div className="px-4 py-3 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  FlowCraft 企业客服
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Dify RAG
                  </span>
                </h3>
                <p className="text-[11px] text-zinc-400">知识库检索 · 多轮记忆 · 容灾降级</p>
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
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                    m.role === "user"
                      ? "bg-indigo-600 text-white rounded-br-sm"
                      : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-sm space-y-2.5"
                  }`}
                >
                  {m.role === "assistant" && m.reasoning && (
                    <details
                      open={m.isStreaming && !m.content}
                      className="rounded-lg bg-zinc-950/70 border border-zinc-800/80 px-2.5 py-2 text-xs text-zinc-400"
                    >
                      <summary className="cursor-pointer font-medium text-indigo-300 flex items-center gap-1 select-none list-none">
                        <ChevronDown className="w-3.5 h-3.5" />
                        <span>深度思考过程 (DeepSeek V4.1)</span>
                      </summary>
                      <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-zinc-400/90 border-l-2 border-indigo-500/40 pl-2">
                        {m.reasoning}
                      </p>
                    </details>
                  )}

                  {m.role === "user" ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                  ) : (
                    <div className="space-y-1">
                      {m.content ? (
                        formatSimpleMarkdown(m.content)
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                          {m.workflowStatus || "正在检索知识库并生成回答..."}
                        </span>
                      )}
                    </div>
                  )}

                  {/* RAG 知识库引用溯源 */}
                  {m.role === "assistant" && m.citations && m.citations.length > 0 && (
                    <details className="rounded-lg bg-zinc-950/80 border border-emerald-500/20 px-2.5 py-1.5 text-[11px] text-zinc-400">
                      <summary className="cursor-pointer font-medium text-emerald-300 flex items-center gap-1.5 select-none list-none">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>已检索企业知识库（{m.citations.length} 条引用片段）</span>
                      </summary>
                      <div className="mt-2 space-y-2 border-t border-zinc-800 pt-2">
                        {m.citations.map((c, i) => (
                          <div key={i} className="space-y-0.5">
                            <div className="flex items-center justify-between text-zinc-300 font-medium">
                              <span className="truncate">{c.documentName}</span>
                              {c.score !== null && (
                                <span className="text-emerald-400 shrink-0 ml-2">
                                  匹配度 {Math.round(c.score * 100)}%
                                </span>
                              )}
                            </div>
                            <p className="text-zinc-500 line-clamp-2">{c.content}</p>
                          </div>
                        ))}
                      </div>
                    </details>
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

                  {/* LLMOps 评价反馈栏 */}
                  {m.role === "assistant" && !m.isStreaming && m.id !== "welcome" && m.content && (
                    <div className="flex items-center justify-between pt-1 border-t border-zinc-800/70 text-[11px] text-zinc-500">
                      <span>{m.engine === "dify-rag" ? "引擎：Dify RAG" : "引擎：DeepSeek V4.1"}</span>
                      <div className="flex items-center gap-1.5">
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
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="pt-1 flex flex-col gap-2">
                <p className="text-[11px] text-zinc-500 font-medium">试试这样问我（检索真实企业手册）：</p>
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

          {/* 快捷留资与容灾降级模式栏 */}
          <div className="px-3 pt-2 bg-zinc-900/80 border-t border-zinc-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenLeadModal?.("Enterprise 企业定制版")}
              className="text-[11px] text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1 font-medium cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              预约架构师演示
            </button>
            <div className="inline-flex rounded-lg bg-zinc-950 border border-zinc-800 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setThinkingMode(true)}
                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                  thinkingMode ? "bg-indigo-600 text-white" : "text-zinc-400"
                }`}
              >
                深度思考
              </button>
              <button
                type="button"
                onClick={() => setThinkingMode(false)}
                className={`px-2 py-0.5 rounded-md font-medium cursor-pointer ${
                  !thinkingMode ? "bg-emerald-600 text-white" : "text-zinc-400"
                }`}
              >
                极速直答
              </button>
            </div>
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
              placeholder="输入问题，例如：Pro 版多少钱？"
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
