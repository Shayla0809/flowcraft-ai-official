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
    title: "精准理解企业私有知识",
    desc: "快速导入产品手册、价格表与帮助文档，自动完成语义索引与精准问答，回答严格围绕企业真实业务，告别胡编乱造。",
    color: "from-indigo-500/20 to-cyan-500/10 border-indigo-500/30",
  },
  {
    icon: Sparkles,
    title: "7×24 全天候秒级响应",
    desc: "支持多轮上下文记忆与智能调度，面对复杂套餐对比、技术咨询与高峰期并发访问，依然保持毫秒级流畅回复。",
    color: "from-cyan-500/20 to-emerald-500/10 border-cyan-500/30",
  },
  {
    icon: Workflow,
    title: "高意向线索自动转化",
    desc: "在对话中智能识别采购、报价与私有化定制意向，主动引导客户预约演示并秒级同步至销售团队，不漏掉任何商机。",
    color: "from-purple-500/20 to-pink-500/10 border-purple-500/30",
  },
  {
    icon: Lock,
    title: "企业级安全与隐私隔离",
    desc: "全链路强制加密传输，租户级数据严格隔离，企业上传的私有资料与客户对话绝不用于外部公开模型训练。",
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
    desc: "年付享 8 折（¥950/年），适合正式上线运营的团队",
    features: [
      "10 个 AI 应用与多节点工作流",
      "10,000 条/月高并发对话",
      "自定义品牌 Logo 与去水印",
      "线索实时推送至飞书 / 企业微信",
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
      "支持私有化内网与独立集群部署",
      "企业级数据隔离、审计日志与 SSO",
      "SLA 99.95% + 专属架构师 1 对 1",
    ],
    highlight: false,
    cta: "预约企业演示",
  },
];

const FAQS = [
  {
    q: "接入 FlowCraft AI 需要多久？是否需要专业研发？",
    a: "标准 SaaS 版最快 10 分钟即可完成接入：上传您的产品手册或 FAQ 文档，复制一行官网挂件代码即可上线；如需深度对接内部系统，我们的架构师也会提供全程协助。",
  },
  {
    q: "产品价格或功能更新后，怎么同步更新客服知识？",
    a: "只需在后台重新上传或修改对应的文档内容，系统会在数秒内自动完成增量更新，官网客服立即按最新信息回答客户。",
  },
  {
    q: "支持将高意向咨询客户自动同步到飞书或内部 CRM 吗？",
    a: "支持。客户提交预约演示或企业咨询表单后，系统会自动生成工单并实时推送至您的飞书、企业微信或已有 CRM 系统。",
  },
  {
    q: "我们的企业私有资料和访客对话数据安全吗？",
    a: "全链路采用 HTTPS/TLS 加密传输，所有业务知识库采用租户级隔离存储，且绝不会将您的私有数据用于任何公开大模型的训练。",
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
              产品能力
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
              在线咨询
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
            <span>全新一代企业级 AI 智能客服与工作流平台</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
            10 分钟为你的产品接入
            <span className="block mt-2 bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              懂业务、能转化的 AI 产品顾问
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            FlowCraft AI 帮助成长型团队一站式沉淀企业私有知识库、构建智能接待工作流并自动捕获高意向商机，
            7×24 小时精准解答产品定价、技术支持与售前咨询。
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => setOpenChat(true)}
              className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              立即免费咨询
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => triggerLead("Enterprise 企业定制版")}
              className="rounded-xl border border-zinc-700 bg-zinc-900/80 hover:bg-zinc-800 px-6 py-3.5 text-sm font-semibold text-zinc-200 inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4 text-indigo-400" />
              预约 1 对 1 产品演示
            </button>
          </div>
        </div>
      </section>

      {/* 核心能力 Bento Grid */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-bold text-white">为真实商业转化而设计</h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            让每一位官网访客都能获得专业、即时、有温度的顾问式接待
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
            可向右下角在线顾问询问方案细节，或直接点击预约提交需求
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
        © 2026 FlowCraft AI 智流工坊 · 企业级 AI 智能客服与工作流平台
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
