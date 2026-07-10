"use client";

import { createPortal } from "react-dom";
import { ShieldCheck } from "lucide-react";
import { useRegisterToolInteraction } from "lyzr-client-tools";

import { Button } from "@/components/ui/button";

type ConfirmPayload = { summary?: string };

/**
 * Human-in-the-loop responder for the `submit_onboarding` tool. When the agent
 * calls that tool, its handler `await start(...)`s this interaction, which
 * pauses the round-trip and shows this confirmation modal. Approving resolves
 * the handler (it then persists); cancelling rejects it (nothing is saved).
 *
 * Rendered via a portal so it overlays the whole screen regardless of where
 * it's mounted in the tree.
 */
export function SubmitOnboardingConfirm() {
  const { show, payload, approve, reject } = useRegisterToolInteraction<
    boolean,
    ConfirmPayload
  >("submit_onboarding");

  if (!show || typeof document === "undefined") return null;

  return createPortal(
    <div className="animate-fade-up fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
      <div className="glass-soft w-full max-w-sm space-y-4 rounded-2xl border border-[var(--glass-border)] p-6 shadow-[0_24px_60px_-20px_oklch(0.145_0_0/0.5)]">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-neutral-700 to-neutral-900 text-white">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold tracking-tight">
              Confirm submission
            </h3>
            <p className="text-xs text-muted-foreground">
              The assistant needs your approval to continue.
            </p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          {payload?.summary ??
            "Submit the onboarding form and save these details?"}
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <Button
            variant="ghost"
            onClick={() => reject()}
            className="text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>
          <Button
            onClick={() => approve()}
            className="gap-1.5 shadow-[0_4px_14px_-4px_oklch(0.145_0_0/0.35)]"
          >
            Submit
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
