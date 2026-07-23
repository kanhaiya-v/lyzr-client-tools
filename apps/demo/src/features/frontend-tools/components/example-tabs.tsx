"use client";

import { useState } from "react";
import { Code2, Eye, BookText, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { ChatLayout } from "@/features/chat/components/chat-layout";
import { ExampleDocs } from "@/features/frontend-tools/components/example-docs";
import {
  CodeExplorer,
  type CodeFile,
} from "@/features/frontend-tools/components/code-explorer";

type TabId = "preview" | "documentation" | "code";

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "preview", label: "Preview", icon: Eye },
  { id: "documentation", label: "Documentation", icon: BookText },
  { id: "code", label: "Code", icon: Code2 },
];

/**
 * The Frontend Tool Calls example, presented as three tabs: a live Preview
 * (the working agent chat), Documentation (how it's built), and Code (the key
 * source files). Preview stays mounted across tab switches so its chat/session
 * state is preserved.
 */
export function ExampleTabs({ codeFiles }: { codeFiles: CodeFile[] }) {
  const [tab, setTab] = useState<TabId>("preview");

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Tab bar */}
      <div className="flex shrink-0 justify-center px-3 pt-3">
        <div
          role="tablist"
          aria-label="Example views"
          className="glass-soft flex items-center gap-1 rounded-full p-1"
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all",
                  active
                    ? "bg-neutral-900 text-white shadow-[0_4px_14px_-6px_oklch(0.145_0_0/0.5)]"
                    : "text-muted-foreground hover:bg-black/[0.05] hover:text-foreground"
                )}
              >
                <t.icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Panels */}
      <div className="relative min-h-0 flex-1">
        {/* Preview stays mounted (hidden when inactive) to keep chat state. */}
        <div className={cn("absolute inset-0", tab !== "preview" && "hidden")}>
          <ChatLayout />
        </div>

        {tab === "documentation" && (
          <div className="absolute inset-0">
            <ExampleDocs />
          </div>
        )}

        {tab === "code" && (
          <div className="absolute inset-0 p-3">
            <div className="glass-panel h-full overflow-hidden rounded-2xl">
              <CodeExplorer files={codeFiles} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
