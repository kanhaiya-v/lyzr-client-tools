"use client";

import { MessageSquareText, Sparkles } from "lucide-react";

import { DataTable } from "@/components/data-table";
import { useWorkspaceStore } from "@/store/workspace-store";
import { OnboardingForm } from "@/features/frontend-tools/components/onboarding-form";
import { useCustomerInformationStore } from "@/features/frontend-tools/store/customer-information-store";

/** Start screen shown until the agent activates a workflow. */
function WorkspaceWelcome() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <div className="animate-fade-up flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_8px_24px_-8px_oklch(0.145_0_0/0.4)]">
        <Sparkles className="size-7" />
      </div>
      <h2
        className="animate-fade-up mt-5 text-xl font-semibold tracking-tight"
        style={{ animationDelay: "80ms" }}
      >
        Let&apos;s get started
      </h2>
      <p
        className="animate-fade-up mt-2 max-w-xs text-sm text-muted-foreground"
        style={{ animationDelay: "140ms" }}
      >
        Start a chat with the agent to complete a customer onboarding or find
        existing customer information. Your workspace will open here.
      </p>

      <div
        className="animate-fade-up mt-6 flex flex-col gap-2 text-left"
        style={{ animationDelay: "200ms" }}
      >
        {[
          "Onboard a new customer",
          "Find customers at company Lyzr",
          "Show me the latest customers",
        ].map((example) => (
          <div
            key={example}
            className="glass-soft flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted-foreground"
          >
            <MessageSquareText className="size-3.5 shrink-0" />
            <span>&ldquo;{example}&rdquo;</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** customer_information workflow view — renders the store's table data. */
function CustomerInformationView() {
  const title = useCustomerInformationStore((s) => s.title);
  const subtitle = useCustomerInformationStore((s) => s.subtitle);
  const rows = useCustomerInformationStore((s) => s.rows);
  return <DataTable title={title} subtitle={subtitle} data={rows} />;
}

/**
 * Route sidebar for the Frontend Tool Calls workspace. Renders the view for
 * the active workflow from the global workspace store.
 */
export function FrontendToolsSidebar() {
  const activeWorkflow = useWorkspaceStore((s) => s.activeWorkflow);

  return (
    <div className="h-full overflow-y-auto">
      {activeWorkflow === "customer_onboarding" ? (
        <OnboardingForm />
      ) : activeWorkflow === "customer_information" ? (
        <CustomerInformationView />
      ) : (
        <WorkspaceWelcome />
      )}
    </div>
  );
}
