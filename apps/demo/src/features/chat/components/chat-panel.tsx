"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Plus, Send, Wrench } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  getMessageContent,
  getMessageToolCalls,
  useChatStore,
} from "@/features/chat/store/chat-store";
import { useSendMessage } from "@/features/chat/api/use-send-message";
import { MarkdownMessage } from "@/features/chat/components/markdown-message";
import { startNewSession } from "@/store/session-store";

/**
 * The left-hand chat panel: message history + composer. Messages live in the
 * chat store; sending is handled by the React Query mutation.
 */
export function ChatPanel() {
  const messages = useChatStore((s) => s.messages);
  const { mutate, isPending } = useSendMessage();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // An "ongoing session" = the conversation has moved past the welcome message.
  const hasOngoingSession = messages.length > 1;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isPending]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isPending) return;

    mutate(text);
    setDraft("");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-4 py-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          Conversation
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={startNewSession}
          disabled={!hasOngoingSession}
          className="h-7 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Plus className="size-3.5" />
          New session
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-4 p-5">
          {messages.map((message) => {
            const content = getMessageContent(message.response);
            const toolCalls = getMessageToolCalls(message.response);

            // Tool-call turn (may also carry content) — render distinctly from
            // a normal reply: a dashed "action" card with the tool chip(s) and,
            // if present, the accompanying note.
            if (message.role === "assistant" && toolCalls.length > 0) {
              return (
                <div
                  key={message.id}
                  className="animate-fade-up flex items-start gap-2.5"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Wrench className="size-4" />
                  </div>
                  <div className="max-w-[80%] space-y-1.5 rounded-2xl rounded-tl-md border border-dashed border-foreground/20 bg-white/30 px-3.5 py-2.5 backdrop-blur-md">
                    {content && (
                      <div className="text-sm italic text-muted-foreground">
                        <MarkdownMessage content={content} />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1">
                      {toolCalls.map((t) => (
                        <span
                          key={t.id}
                          className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2 py-0.5 font-mono text-[11px] text-foreground/70"
                        >
                          <Wrench className="size-3" />
                          {t.function.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }

            if (!content) return null;

            return (
              <div
                key={message.id}
                className={
                  message.role === "user"
                    ? "animate-fade-up flex justify-end"
                    : "animate-fade-up flex items-start gap-2.5"
                }
              >
                {message.role === "assistant" && (
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_4px_12px_-4px_oklch(0.145_0_0/0.35)]">
                    <Bot className="size-4" />
                  </div>
                )}
                <div
                  className={
                    message.role === "user"
                      ? "max-w-[80%] rounded-2xl rounded-br-md bg-neutral-900 px-3.5 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-12px_oklch(0.145_0_0/0.45)] whitespace-pre-wrap"
                      : "glass-soft max-w-[80%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm"
                  }
                >
                  {message.role === "assistant" ? (
                    <MarkdownMessage content={content} />
                  ) : (
                    content
                  )}
                </div>
              </div>
            );
          })}

          {isPending && (
            <div className="animate-fade-up flex items-start gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_4px_12px_-4px_oklch(0.145_0_0/0.35)]">
                <Bot className="size-4" />
              </div>
              <div className="glass-soft flex items-center gap-1 rounded-2xl rounded-tl-md px-3.5 py-3">
                <Dot delay="0ms" />
                <Dot delay="150ms" />
                <Dot delay="300ms" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <form
        onSubmit={handleSend}
        className="m-3 mt-0 flex items-center gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/50 p-2 backdrop-blur-md transition-colors focus-within:border-foreground/20 focus-within:shadow-[0_8px_24px_-12px_oklch(0.145_0_0/0.25)]"
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message..."
          aria-label="Message"
          disabled={isPending}
          className="border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim() || isPending}
          className="shrink-0 rounded-xl shadow-[0_4px_14px_-4px_oklch(0.145_0_0/0.35)] transition-transform hover:scale-105 active:scale-95 disabled:shadow-none"
        >
          <Send className="size-4" />
          <span className="sr-only">Send</span>
        </Button>
      </form>
    </div>
  );
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
      style={{ animationDelay: delay }}
    />
  );
}
