import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlowCraft AI 智流工坊 | 新一代 DeepSeek V4.1 企业工作流平台",
  description:
    "10 分钟为你的产品接入 DeepSeek V4.1（1M 上下文 · 思考/极速双模）智能客服与私有知识库工作流。边缘密钥隔离、流式思考链展示、支持一键部署。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen antialiased selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
