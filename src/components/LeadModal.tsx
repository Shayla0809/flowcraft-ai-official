"use client";

import { useState } from "react";
import { CalendarCheck, CheckCircle2, Loader2, X } from "lucide-react";

export default function LeadModal({
  open,
  defaultPlan,
  onClose,
}: {
  open: boolean;
  defaultPlan?: string;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [company, setCompany] = useState("");
  const [plan, setPlan] = useState(defaultPlan || "Pro 专业版 (¥99/月)");
  const [requirement, setRequirement] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ticketId: string; message: string } | null>(null);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact,
          company,
          plan: defaultPlan || plan,
          requirement,
          source: "FlowCraft AI 官网留资弹窗",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");
      setResult({ ticketId: data.ticketId, message: data.message });
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-white text-base">预约架构师演示 / 企业咨询</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {result ? (
            <div className="text-center space-y-4 py-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <div className="space-y-1.5">
                <p className="text-base font-bold text-white">需求提交成功！</p>
                <p className="text-xs text-indigo-300 font-mono">工单号：{result.ticketId}</p>
                <p className="text-sm text-zinc-300 leading-relaxed pt-1">{result.message}</p>
              </div>
              <button
                onClick={() => {
                  setResult(null);
                  setName("");
                  setContact("");
                  setRequirement("");
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
              >
                完成
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">您的称呼 *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：张先生 / 运营负责人"
                  className="w-full bg-zinc-900 border border-zinc-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">微信 / 手机号 / 邮箱 *</label>
                <input
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="方便架构师联系您的方式"
                  className="w-full bg-zinc-900 border border-zinc-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">公司/团队名称</label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="选填"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">意向方案</label>
                  <select
                    value={defaultPlan || plan}
                    onChange={(e) => setPlan(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-indigo-500 rounded-xl px-2.5 py-2 text-white outline-none"
                  >
                    <option value="Starter 免费版">Starter 免费版</option>
                    <option value="Pro 专业版 (¥99/月)">Pro 专业版 (¥99/月)</option>
                    <option value="Enterprise 企业定制版">Enterprise 企业定制</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">业务场景与需求描述</label>
                <textarea
                  rows={3}
                  value={requirement}
                  onChange={(e) => setRequirement(e.target.value)}
                  placeholder="例如：想接入企业内部飞书知识库，预计日均 5000 次咨询，需要私有化部署..."
                  className="w-full bg-zinc-900 border border-zinc-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-white outline-none resize-none"
                />
              </div>
              {error && <p className="text-xs text-rose-400">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                提交并触发工作流通知
              </button>
              <p className="text-[11px] text-zinc-500 text-center">
                提交后将自动同步至 n8n / 飞书线索流转工作流
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
