"use client";

import { useRegisterAppState } from "lyzr-client-tools";

import { getWorkspaceSnapshot } from "@/store/workspace-store";
import { getOnboardingSnapshot } from "@/features/frontend-tools/store/onboarding-store";
import { getCustomerInformationSnapshot } from "@/features/frontend-tools/store/customer-information-store";

/**
 * Declares the app-state slices shared with the agent via
 * system_prompt_variables. Each getter reads fresh from its store, and returns
 * undefined when its workflow isn't active so the slice is omitted. The library
 * assembles `app_state` + `subagent_states_scope` from these. Renders nothing.
 */
export function AppStateRegistrar() {
  // Global workflow state — always shared, not scoped to a subagent.
  useRegisterAppState("workflow", () => getWorkspaceSnapshot());

  // Onboarding data — only while that workflow is active.
  useRegisterAppState(
    "onboarding",
    () =>
      getWorkspaceSnapshot().activeWorkflow === "customer_onboarding"
        ? getOnboardingSnapshot()
        : undefined,
    { agents: ["customer_onboarding_agent"] }
  );

  // Customer-information data — only while that workflow is active.
  useRegisterAppState(
    "customer_information",
    () =>
      getWorkspaceSnapshot().activeWorkflow === "customer_information"
        ? getCustomerInformationSnapshot()
        : undefined,
    { agents: ["customer_information_retreival_agent"] }
  );

  return null;
}
