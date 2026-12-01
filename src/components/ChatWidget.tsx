"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, MessageSquare, Send, Sparkles, X, ChevronDown, Loader2, Trash2 } from "lucide-react";

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning?: string;
  isStreaming?: boolean;
}

const QUICK_QUESTIONS = [
  "你们有哪些套餐和价格？",
  "支持私有化部署和数据安全吗？",
  "FlowCraft AI 和普通客服机器人有什么区别？",
];

function formatSimpleMarkdown(text: string) {
  return text
    .split("\n")
    .map((line, idx) => {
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
}: {
  externalOpen?: boolean;
  onExternalOpenHandled?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [thinkingMode, setThinkingMode] = useState(true);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "你好！我是 **FlowCraft AI** 的 DeepSeek V4.1 智能客服（1M 超长上下文 · 思考/极速双模）。\n你可以问我关于产品功能、定价方案、数据安全或接入方式的任何问题：",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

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

  async function sendMessage(textToSend?: string) {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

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
        body: JSON.stringify({ messages: apiMessages, thinking: thinkingMode }),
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
            if (payload.type === "reasoning") {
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
                  m.id === assistantId ? { ...m, content: m.content + payload.text } : m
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
      {/* 右下角悬浮按钮 */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl shadow-indigo-500/40 ring-1 ring-white/20 hover:bg-indigo-500 transition-all hover:scale-105 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-cyan-300" />
          <span>DeepSeek V4.1 智能客服</span>
          <MessageSquare className="w-4 h-4" />
        </button>
      )}

      {/* 聊天窗口 */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-[410px] h-[590px] max-h-[82vh] rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl shadow-black/70 flex flex-col overflow-hidden">
          {/* 顶部栏 */}
          <div className="px-4 py-3.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  FlowCraft 智能客服
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    DeepSeek V4.1
                  </span>
                </h3>
                <p className="text-[11px] text-zinc-400">1M 上下文 · 思考/极速双模</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setMessages((prev) => [prev[0]])}
                title="清空对话"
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
                      : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-bl-sm space-y-2"
                  }`}
                >
                  {/* DeepSeek V4.1 深度思考过程折叠块 */}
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
                          正在深度思考并检索知识库...
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* 快捷提问按钮 */}
            {messages.length === 1 && (
              <div className="pt-1 flex flex-col gap-2">
                <p className="text-[11px] text-zinc-500 font-medium">试试这样问我：</p>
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

          {/* 模式切换与输入框 */}
          <div className="px-3 pt-2 bg-zinc-900/80 border-t border-zinc-800 flex items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-400">推理模式：</span>
            <div className="inline-flex rounded-lg bg-zinc-950 border border-zinc-800 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setThinkingMode(true)}
                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  thinkingMode ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                🧠 深度思考
              </button>
              <button
                type="button"
                onClick={() => setThinkingMode(false)}
                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  !thinkingMode ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                ⚡ 极速直答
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
