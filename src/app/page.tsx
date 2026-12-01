"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bot,
  Check,
  Database,
  Lock,
  Sparkles,
  Workflow,
  Zap,
  ChevronDown,
} from "lucide-react";
import ChatWidget from "@/components/ChatWidget";

const FEATURES = [
  {
    icon: Sparkles,
    title: "DeepSeek V4.1 思考 / 极速双模引擎",
    desc: "接入最新 deepseek-flash（1M 上下文），支持深度思考链展示与极速直答一键切换，兼顾复杂方案准确率与毫秒级响应。",
    color: "from-indigo-500/20 to-cyan-500/10 border-indigo-500/30",
  },
  {
    icon: Database,
    title: "私有知识库秒级挂载",
    desc: "把你的产品手册、价格表、FAQ 注入服务端上下文，回答严格围绕真实业务，拒绝胡编乱造。",
    color: "from-cyan-500/20 to-emerald-500/10 border-cyan-500/30",
  },
  {
    icon: Lock,
    title: "服务端代理 · 密钥零泄露",
    desc: "API Key 全部托管在 Next.js / Cloudflare Workers 加密环境变量中，前端浏览器抓包也看不到任何密钥。",
    color: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30",
  },
  {
    icon: Workflow,
    title: "全球边缘网络低延迟",
    desc: "静态前端与边缘 API 同域部署，无需购置传统服务器即可享受全球 CDN 加速与自动 HTTPS。",
    color: "from-purple-500/20 to-pink-500/10 border-purple-500/30",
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
  },
  {
    name: "Pro 专业版",
    price: "¥99",
    period: "/月",
    desc: "适合正式上线运营的独立产品与 SaaS",
    features: [
      "10 个 AI 应用与工作流",
      "10,000 条/月 DeepSeek V4.1 对话",
      "自定义品牌去水印",
      "飞书 / Webhook 线索实时推送",
      "7 天无理由全额退款保障",
    ],
    highlight: true,
  },
  {
    name: "Enterprise 企业版",
    price: "定制报价",
    period: "",
    desc: "适合中大型团队的高并发与私有化需求",
    features: ["不限应用与并发额度", "支持私有化 Docker 部署", "企业级数据隔离与审计日志", "专属架构师 1 对 1 支持"],
    highlight: false,
  },
];

const FAQS = [
  {
    q: "为什么把 DeepSeek API 放在后端路由而不是前端直接调用？",
    a: "前端代码在浏览器里完全透明，直接请求会把 API Key 暴露给所有访客造成盗刷。通过 /api/chat 服务端代理，密钥永远留在服务器或边缘环境变量里。",
  },
  {
    q: "支持展示 DeepSeek V4.1 的深度思考过程并切换极速模式吗？",
    a: "支持。流式解析器会读取 reasoning_content 与 content，并在气泡上方展示可折叠的思考链；客服窗底部也支持一键在「深度思考」与「极速直答」间切换。",
  },
  {
    q: "我们的业务资料和对话数据安全吗？",
    a: "全链路采用 HTTPS/TLS 加密，支持租户级知识库隔离，且不会将您的私有数据用于公开模型训练。",
  },
  {
    q: "可以部署到 Cloudflare Workers 吗？",
    a: "可以！本项目原生兼容本地 Next.js 开发与 Cloudflare Workers 边缘全栈部署，免费额度即可支撑日均上万次访问。",
  },
];

export default function SaaSOfficialPage() {
  const [openChat, setOpenChat] = useState(false);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">FlowCraft AI</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm text-zinc-400 font-medium">
            <a href="#features" className="hover:text-white transition-colors">
              核心能力
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              定价方案
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              常见问题
            </a>
          </nav>

          <button
            onClick={() => setOpenChat(true)}
            className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            体验 V4.1 智能客服
          </button>
        </div>
      </header>

      {/* Hero 区 */}
      <section className="relative pt-20 pb-24 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/30 via-zinc-950 to-zinc-950" />
        <div className="max-w-4xl mx-auto text-center space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>已全面接入最新 DeepSeek V4.1（1M 上下文 · 思考/极速双模）</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
            10 分钟为你的产品接入
            <span className="block mt-2 bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              会深度思考的 AI 智能客服
            </span>
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            FlowCraft AI 帮独立开发者与成长型团队一站式托管私有知识库、边缘流式代理与推理型客服助手，
            密钥全服务端隔离，7×24 小时精准解答产品定价、技术支持与售前咨询。
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => setOpenChat(true)}
              className="rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3.5 text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              立即对话 DeepSeek V4.1 客服
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#pricing"
              className="rounded-xl border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 px-6 py-3.5 text-sm font-semibold text-zinc-200 transition-colors"
            >
              查看套餐定价
            </a>
          </div>
        </div>
      </section>

      {/* 核心能力 Bento Grid */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-bold text-white">为真实商业上线而设计</h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            不只是套壳对话，而是完整的全栈安全与边缘推理架构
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
            随时可向右下角 DeepSeek V4.1 客服询问套餐对比与推荐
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
                onClick={() => setOpenChat(true)}
                className={`w-full py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                  plan.highlight
                    ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-100"
                }`}
              >
                咨询此方案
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
        FlowCraft AI 智流工坊 · Powered by Next.js + DeepSeek V4.1 + Cloudflare Workers (P04 实战项目)
      </footer>

      {/* 右下角 DeepSeek V4.1 智能客服挂件 */}
      <ChatWidget externalOpen={openChat} onExternalOpenHandled={() => setOpenChat(false)} />
    </div>
  );
}
