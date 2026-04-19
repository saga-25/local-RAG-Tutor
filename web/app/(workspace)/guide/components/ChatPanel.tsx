"use client";

import { useRef, useEffect, useState } from "react";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import MarkdownRenderer from "@/components/common/MarkdownRenderer";
import "katex/dist/katex.min.css";
import { useTranslation } from "react-i18next";
import { ChatMessage } from "../types";

interface ChatPanelProps {
  messages: ChatMessage[];
  isLearning: boolean;
  currentKnowledgeTitle?: string;
  currentKnowledgeIndex?: number;
  onSendMessage: (message: string) => void;
}

export default function ChatPanel({
  messages,
  isLearning,
  currentKnowledgeTitle,
  currentKnowledgeIndex,
  onSendMessage,
}: ChatPanelProps) {
  const { t } = useTranslation();
  const [inputMessage, setInputMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || sendingMessage) return;

    setSendingMessage(true);
    const message = inputMessage;
    setInputMessage("");

    try {
      await onSendMessage(message);
    } finally {
      setSendingMessage(false);
    }
  };

  const isPendingSystemMessage = (content: string) =>
    /loading|generating|pending|working/i.test(content);

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white via-slate-50 to-slate-100 shadow-[0_18px_50px_rgba(15,23,42,0.10)] dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
      <div className="flex items-center gap-2 border-b border-slate-100 bg-white/90 px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/20">
          <MessageSquare className="h-4 w-4" />
        </span>
        <span>{t("Learning Assistant")}</span>
      </div>

      {isLearning && currentKnowledgeTitle && (
        <div className="border-b border-indigo-100 bg-indigo-50/80 px-4 py-2 text-xs text-indigo-800 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-200">
          {t("Current page")}: {currentKnowledgeIndex !== undefined ? currentKnowledgeIndex + 1 : ""}
          {currentKnowledgeIndex !== undefined ? ". " : ""}
          {currentKnowledgeTitle}
        </div>
      )}

      <div
        ref={chatContainerRef}
        className="flex-1 space-y-4 overflow-y-auto bg-slate-50/40 p-4 dark:bg-slate-950/20"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "rounded-tr-none border border-indigo-500/20 bg-gradient-to-br from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-500/20"
                  : msg.role === "system" && isPendingSystemMessage(msg.content)
                    ? "rounded-tl-none border border-amber-200 bg-amber-50 text-amber-950 shadow-sm dark:bg-amber-500/10 dark:text-amber-100"
                    : msg.role === "system"
                      ? "rounded-tl-none border border-sky-200 bg-sky-50 text-sky-950 shadow-sm dark:bg-sky-500/10 dark:text-sky-100"
                      : "rounded-tl-none border border-slate-200 bg-white/95 text-slate-800 shadow-sm shadow-slate-900/5 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100"
              }`}
            >
              {typeof msg.knowledge_index === "number" && (
                <div className="mb-2 text-[11px] font-semibold tracking-wide opacity-70">
                  {t("Knowledge Point")} {msg.knowledge_index + 1}
                </div>
              )}
              {msg.role === "system" || msg.role === "assistant" ? (
                <MarkdownRenderer
                  content={msg.content}
                  variant="compact"
                  className="prose-sm max-w-none text-sm text-inherit prose-p:my-1.5 prose-p:text-inherit prose-headings:text-inherit prose-strong:text-inherit prose-li:text-inherit prose-ol:text-inherit prose-ul:text-inherit prose-a:text-indigo-600 dark:prose-a:text-indigo-300"
                />
              ) : (
                <p className="text-inherit">{msg.content}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {isLearning && (
        <div className="border-t border-slate-100 bg-white/95 p-3 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="relative flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-2.5 py-2 shadow-inner dark:border-slate-700 dark:bg-slate-800/80">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
              placeholder={t("Have any questions? Feel free to ask...")}
              disabled={sendingMessage}
              className="flex-1 rounded-xl border border-transparent bg-transparent py-2.5 pl-4 pr-10 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || sendingMessage}
              className="rounded-xl bg-indigo-600 p-2.5 text-white shadow-lg shadow-indigo-500/20 transition-all hover:bg-indigo-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sendingMessage ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
