"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * A refined, monochrome code block: mono type on a soft glass surface, with an
 * optional filename chip and a copy button. No syntax highlighting on purpose —
 * it keeps the docs quiet and consistent with the app's glass aesthetic.
 */
export function CodeBlock({
  code,
  filename,
  lang = "tsx",
  className,
}: {
  code: string;
  filename?: string;
  lang?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable — ignore.
    }
  }

  return (
    <div
      className={cn(
        "group/code glass-soft relative overflow-hidden rounded-2xl",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-4 py-2">
        <span className="font-mono text-[11px] tracking-wide text-muted-foreground">
          {filename ?? lang}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="size-3.5" /> Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 text-[12.5px] leading-relaxed">
        <code className="font-mono text-foreground/90">{code}</code>
      </pre>
    </div>
  );
}
