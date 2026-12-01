"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Check,
  Database,
  Lock,
  Sparkles,
  Workflow,
  Zap,
  ChevronDown,
} from "lucide-react";
import ChatWidget from "@/components/ChatWidget";
import LeadModal from "@/components/LeadModal";

const FEATURES = [
  {
    icon: Database,
    title: "Dify RAG 知识库 + 引用溯源",
    desc: "接入真实 Dify Chatflow 检索增强工作流，每条回答自动匹配产品手册片段并标注文档来源与相似度分数，告别大模型幻觉。",
    color: "from-indigo-500/20 to-cyan-500/10 border-indigo-500/30",
  },
  {
    icon: Sparkles,
    title: "双引擎高可用容灾降级",
    desc: "边缘网关优先路由 Dify 工作流；遇到超时或额度耗尽时自动毫秒级降级至 DeepSeek V4.1（deepseek-flash），保障客服 7×24 在线。",
    color: "from-cyan-500/20 to-emerald-500/10 border-cyan-500/30",
  },
  {
    icon: Workflow,
    title: "意向捕获 + n8n / 飞书自动流转",
    desc: "智能识别企业定制与报价咨询意向，引导提交留资表单并触发 n8n Webhook / 飞书通知，打通获客转化闭环。",
    color: "from-purple-500/20 to-pink-500/10 border-purple-500/30",
  },
  {
    icon: Lock,
    title: "边缘代理 · 双重密钥零泄露",
    desc: "DIFY_API_KEY 与 DEEPSEEK_API_KEY 全部托管在 Cloudflare Workers 服务端加密环境变量中，前端抓包零风险。",
    color: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30",
  },
];

const PLANS = [
  {
    name: "Starter 免费版",
    price: "¥0",
    period: "/月",
    desc: "适合个人开发者与冷启动项目体验",
    features: ["1 个 AI 智能客服应用", "100 条/月免费对话额度", "基础产品知识库挂载", "社区技术支持"],
    highlight: false,
    cta: "免费咨询开通",
  },
  {
    name: "Pro 专业版",
    price: "¥99",
    period: "/月",
    desc: "年付享 8 折（¥950/年），适合正式上线运营的 SaaS",
    features: [
      "10 个 AI 应用与多节点工作流",
      "10,000 条/月高并发对话",
      "DeepSeek V4.1 双模 + 自定义去水印",
      "飞书 / n8n Webhook 线索实时推送",
      "7 天无理由全额退款保障",
    ],
    highlight: true,
    cta: "立即预约试用",
  },
  {
    name: "Enterprise 企业定制版",
    price: "¥1,999+",
    period: "/月起",
    desc: "适合中大型团队的高并发与私有化部署需求",
    features: [
      "不限应用与并发额度",
      "支持私有化 Docker / K8s 部署",
      "企业级数据隔离、审计日志与 SSO",
      "SLA 99.95% + 专属架构师 1 对 1",
    ],
    highlight: false,
    cta: "预约企业演示",
  },
];

const FAQS = [
  {
    q: "为什么在服务端调用 Dify API，而不是直接嵌 Dify iframe？",
    a: "直接嵌 iframe 样式受限且无法深度联动官网业务。通过 /api/chat 服务端代理 Dify Chatflow，既能隐藏 DIFY_API_KEY、统一官网品牌 UI，还能做高可用降级（Dify 异常时自动切到 DeepSeek V4.1）和意向留资联动。",
  },
  {
    q: "客服回答支持知识库引用溯源和质量反馈吗？",
    a: "支持。前端会实时解析 Dify SSE 流中的 retriever_resources 展示来源文档与匹配度，并支持点击 👍/👎 回传 Dify LLMOps 评价接口用于持续调优。",
  },
  {
    q: "客户提交咨询或预约演示后数据流向哪里？",
    a: "通过 /api/lead 边缘接口实时校验后，可自动分发至 n8n 自动化工作流 Webhook 与飞书群通知，实现从官网 AI 接待到销售跟进的完整闭环。",
  },
  {
    q: "可以部署到 Cloudflare Workers 吗？",
    a: "可以！本项目原生兼容本地 Next.js 开发与 Cloudflare Workers 边缘全栈部署，免费额度即可支撑日均上万次访问。",
  },
];

export default function SaaSOfficialPage() {
  const [openChat, setOpenChat] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("Pro 专业版 (¥99/月)");

  function triggerLead(plan: string) {
    setSelectedPlan(plan);
    setLeadModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">FlowCraft AI</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-400 font-medium">
            <a href="#features" className="hover:text-white transition-colors">
              核心架构
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              定价方案
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              常见问题
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => triggerLead("Enterprise 企业定制版")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-indigo-400" />
              预约演示
            </button>
            <button
              onClick={() => setOpenChat(true)}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              体验 Dify RAG 客服
            </button>
          </div>
        </div>
      </header>

      {/* Hero 区 */}
      <section className="relative pt-20 pb-24 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-zinc-950 to-zinc-950" />
        <div className="max-w-4xl mx-auto text-center space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dify RAG 工作流 × DeepSeek V4.1 容灾双引擎 × n8n/飞书线索闭环</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
            10 分钟为你的产品接入
            <span className="block mt-2 bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              企业级 RAG 智能客服与获客工作流
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            FlowCraft AI 将私有文档切片检索、Dify 工作流编排、DeepSeek V4.1 边缘降级与高意向客户留资流转融为一体，
            密钥全服务端隔离，真正打通从 AI 接待到商业转化的最后一公里。
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => setOpenChat(true)}
              className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              立即对话 RAG 智能客服
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => triggerLead("Enterprise 企业定制版")}
              className="rounded-xl border border-zinc-700 bg-zinc-900/80 hover:bg-zinc-800 px-6 py-3.5 text-sm font-semibold text-zinc-200 inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-indigo-400" />
              预约 1 对 1 架构演示
            </button>
          </div>
        </div>
      </section>

      {/* 核心能力 Bento Grid */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-bold text-white">企业级生产架构，而非简单套壳</h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            完整覆盖 RAG 溯源、LLMOps 质量反馈、双引擎容灾与自动化销售线索流转
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className={`rounded-2xl border bg-gradient-to-br p-6 space-y-3 ${f.color}`}
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-950/80 border border-white/10 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-lg font-bold text-white">{f.title}</h3>
                <p className="text-sm text-zinc-300 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 定价方案 */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-bold text-white">透明灵活的订阅方案</h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            可向右下角客服询问方案细节，或直接点击预约提交需求
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 flex flex-col justify-between gap-6 border ${
                plan.highlight
                  ? "bg-zinc-900 border-indigo-500 shadow-xl shadow-indigo-500/10"
                  : "bg-zinc-900/50 border-zinc-800"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-lg text-white">{plan.name}</h3>
                  {plan.highlight && (
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500 text-white">
                      最受欢迎
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">{plan.price}</span>
                  <span className="text-sm text-zinc-400">{plan.period}</span>
                </div>
                <p className="text-xs text-zinc-400">{plan.desc}</p>
                <ul className="space-y-2.5 pt-2">
                  {plan.features.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm text-zinc-300">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => triggerLead(plan.name)}
                className={`w-full py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  plan.highlight
                    ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 常见问题 */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">常见问题 FAQ</h2>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
            >
              <summary className="cursor-pointer font-semibold text-white flex items-center justify-between list-none">
                <span>{item.q}</span>
                <ChevronDown className="w-4 h-4 text-zinc-400 group-open:rotate-180 transition-transform" />
              </summary>
              <p className="mt-3 text-sm text-zinc-400 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-zinc-800 py-8 text-center text-xs text-zinc-500">
        FlowCraft AI 智流工坊 · Dify RAG + DeepSeek V4.1 + n8n/Feishu Workflow + Cloudflare Workers
      </footer>

      <ChatWidget
        externalOpen={openChat}
        onExternalOpenHandled={() => setOpenChat(false)}
        onOpenLeadModal={(plan) => triggerLead(plan || "Enterprise 企业定制版")}
      />

      <LeadModal
        open={leadModalOpen}
        defaultPlan={selectedPlan}
        onClose={() => setLeadModalOpen(false)}
      />
    </div>
  );
}
