"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Plus, Search, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MarkdownMessage } from "@/features/chat/components/markdown-message";
import { useDataQueryStore } from "@/features/data-query/store";
import { useSendDataMessage } from "@/features/data-query/use-send-data-message";

/** Chat panel for the Data Query example (its own store + data agent). */
export function DataQueryPanel() {
  const messages = useDataQueryStore((s) => s.messages);
  const reset = useDataQueryStore((s) => s.reset);
  const { mutate, isPending } = useSendDataMessage();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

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
        <span className="text-xs font-medium text-muted-foreground">Data Query Assistant</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={reset}
          disabled={messages.length <= 1}
          className="h-7 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Plus className="size-3.5" />
          New session
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-4 p-5">
          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="animate-fade-up flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-neutral-900 px-3.5 py-2.5 text-sm font-medium text-white">
                  {m.content}
                </div>
              </div>
            ) : m.tool ? (
              <div key={m.id} className="animate-fade-up flex items-start gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Search className="size-4" />
                </div>
                <div className="glass-soft max-w-[80%] space-y-1.5 rounded-2xl rounded-tl-md px-3.5 py-2.5">
                  {m.content && (
                    <div className="text-sm italic text-muted-foreground">
                      <MarkdownMessage content={m.content} />
                    </div>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2 py-0.5 font-mono text-[11px] text-foreground/70">
                    <Search className="size-3" />
                    {m.tool}
                  </span>
                </div>
              </div>
            ) : m.content ? (
              <div key={m.id} className="animate-fade-up flex items-start gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-neutral-700 to-neutral-900 text-white">
                  <Bot className="size-4" />
                </div>
                <div className="glass-soft max-w-[80%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm">
                  <MarkdownMessage content={m.content} />
                </div>
              </div>
            ) : null
          )}

          {isPending && (
            <div className="animate-fade-up flex items-center gap-2 pl-11 text-xs text-muted-foreground">
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
              Thinking…
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <form
        onSubmit={handleSend}
        className="m-3 mt-0 flex items-center gap-2 rounded-2xl border border-[var(--glass-border)] bg-white/50 p-2 backdrop-blur-md focus-within:border-foreground/20"
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about RFQs…"
          aria-label="Message"
          disabled={isPending}
          className="border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim() || isPending}
          className="shrink-0 rounded-xl"
        >
          <Send className="size-4" />
          <span className="sr-only">Send</span>
        </Button>
      </form>
    </div>
  );
}
