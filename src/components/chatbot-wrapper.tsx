"use client";

import dynamic from "next/dynamic";

const UniversalChatbot = dynamic(
  () => import("@/components/universal-chatbot").then((mod) => mod.UniversalChatbot),
  { ssr: false }
);

export const ChatbotWrapper = () => {
  return <UniversalChatbot />;
};
