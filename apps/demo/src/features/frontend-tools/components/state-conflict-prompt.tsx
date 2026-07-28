"use client";

import { createPortal } from "react-dom";
import { GitPullRequestArrow } from "lucide-react";
import { useRegisterStateConflict } from "lyzr-client-tools";

import { Button } from "@/components/ui/button";

/** Render a proposed-args value compactly for the diff list. */
function formatValue(value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (typeof value === "string") return value || "—";
  return JSON.stringify(value);
}

/**
 * App-state conflict responder. When the agent's `update_onboarding_form` tool
 * (which `guards: ["onboarding"]`) is about to write while the user edited the
 * form mid-request, the library pauses and this prompt appears. "Keep mine"
 * discards the agent's write and tells it the state changed; "Apply the agent's
 * change" runs the handler with the agent's values.
 *
 * Mounted once inside the provider; rendered via a portal so it overlays the
 * screen regardless of where it sits in the tree.
 */
export function StateConflictPrompt() {
  const { show, conflict, approve, reject } = useRegisterStateConflict();

  if (!show || !conflict || typeof document === "undefined") return null;

  // The onboarding tool's proposed args are flat `field: value` pairs (plus an
  // optional `currentStep`) — show them as the agent's intended changes.
  const proposed =
    conflict.proposedArgs && typeof conflict.proposedArgs === "object"
      ? (conflict.proposedArgs as Record<string, unknown>)
      : {};
  const proposedEntries = Object.entries(proposed);

  return createPortal(
    <div className="animate-fade-up fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
      <div className="glass-soft w-full max-w-md space-y-4 rounded-2xl border border-[var(--glass-border)] p-6 shadow-[0_24px_60px_-20px_oklch(0.145_0_0/0.5)]">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white">
            <GitPullRequestArrow className="size-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold tracking-tight">
              You changed this while the agent was working
            </h3>
            <p className="text-xs text-muted-foreground">
              The agent based its update on an earlier version of{" "}
              <span className="font-medium text-foreground">
                {conflict.changedKeys.join(", ")}
              </span>
              .
            </p>
          </div>
        </div>

        {proposedEntries.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-[var(--glass-border)] bg-black/[0.03] p-3">
            <p className="text-xs font-medium text-muted-foreground">
              The agent wants to set:
            </p>
            <ul className="space-y-1 text-sm">
              {proposedEntries.map(([key, value]) => (
                <li key={key} className="flex gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {key}
                  </span>
                  <span className="font-medium">{formatValue(value)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          Keep your version, or let the agent&apos;s update overwrite it?
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <Button
            variant="ghost"
            onClick={() => reject()}
            className="text-muted-foreground hover:text-foreground"
          >
            Keep my version
          </Button>
          <Button
            onClick={() => approve()}
            className="gap-1.5 shadow-[0_4px_14px_-4px_oklch(0.145_0_0/0.35)]"
          >
            Apply the agent&apos;s change
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
