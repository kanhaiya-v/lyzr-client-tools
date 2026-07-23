"use client";

import { useState, type ReactNode } from "react";
import { BookText, Code2, Eye, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type TabId = "preview" | "documentation" | "code";

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "preview", label: "Preview", icon: Eye },
  { id: "documentation", label: "Documentation", icon: BookText },
  { id: "code", label: "Code", icon: Code2 },
];

/**
 * Generic three-tab example shell (Preview / Documentation / Code), matching the
 * Frontend Tool Calls layout. Preview stays mounted (hidden when inactive) so
 * its live state is preserved across tab switches.
 */
export function ExampleWorkbench({
  preview,
  documentation,
  code,
}: {
  preview: ReactNode;
  documentation: ReactNode;
  code: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("preview");

  return (
    <div className="flex h-full min-h-0 flex-col">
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

      <div className="relative min-h-0 flex-1">
        <div className={cn("absolute inset-0", tab !== "preview" && "hidden")}>
          {preview}
        </div>
        {tab === "documentation" && (
          <div className="absolute inset-0">{documentation}</div>
        )}
        {tab === "code" && (
          <div className="absolute inset-0 p-3">
            <div className="glass-panel h-full overflow-hidden rounded-2xl">
              {code}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
