import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlowCraft AI 智流工坊 | 企业级 AI 智能客服与工作流平台",
  description:
    "10 分钟为你的产品接入懂业务、能转化的企业级 AI 产品顾问与自动化获客工作流，支持私有文档学习、7×24 秒级响应与企业级数据安全隔离。",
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
