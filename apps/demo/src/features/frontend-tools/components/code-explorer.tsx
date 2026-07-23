"use client";

import { useState } from "react";
import { FileCode, Lock } from "lucide-react";

import { cn } from "@/lib/utils";
import { CodeBlock } from "@/components/docs/code-block";

export type CodeFile = {
  /** Short label shown in the file list. */
  label: string;
  /** Repo-relative path shown as the file's subtitle. */
  path: string;
  /** One-line explanation of the file's role. */
  description: string;
  /** File contents (read at build time). */
  code: string;
  lang: string;
};

/**
 * Two-column code browser: a list of the files that matter from a consumer's
 * perspective on the left, the selected file's source on the right.
 */
export function CodeExplorer({ files }: { files: CodeFile[] }) {
  const [active, setActive] = useState(0);
  const file = files[active];

  return (
    <div className="flex h-full min-h-0">
      {/* File list */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--glass-border)]">
        <div className="flex items-center gap-2 px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/70">
          <FileCode className="size-3.5" />
          Files
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {files.map((f, i) => (
            <button
              key={f.path}
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                "group/file mb-1 w-full rounded-xl px-3 py-2 text-left transition-colors",
                i === active
                  ? "glass-soft text-foreground"
                  : "text-muted-foreground hover:bg-black/[0.04] hover:text-foreground"
              )}
            >
              <span className="block truncate text-[13px] font-medium">
                {f.label}
              </span>
              <span className="block truncate font-mono text-[10.5px] text-muted-foreground/70">
                {f.path.split("/").slice(-2).join("/")}
              </span>
            </button>
          ))}
        </div>
        <p className="flex items-start gap-1.5 border-t border-[var(--glass-border)] px-4 py-3 text-[11px] leading-snug text-muted-foreground/70">
          <Lock className="mt-0.5 size-3 shrink-0" />
          API keys and agent/session IDs come from environment variables and are
          never shown here.
        </p>
      </aside>

      {/* Code view */}
      <div className="min-w-0 flex-1 overflow-y-auto p-5">
        <div className="mb-3">
          <h3 className="font-heading text-sm font-semibold tracking-tight">
            {file.label}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {file.description}
          </p>
        </div>
        <CodeBlock code={file.code} filename={file.path} lang={file.lang} />
      </div>
    </div>
  );
}
