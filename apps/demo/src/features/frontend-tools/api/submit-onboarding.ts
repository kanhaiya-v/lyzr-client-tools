import {
  flattenOnboardingValues,
  useOnboardingStore,
} from "@/features/frontend-tools/store/onboarding-store";
import { useWorkspaceStore } from "@/store/workspace-store";

/**
 * Validate the onboarding form and, if valid, persist it to the DB via the
 * server route. Toggles the store's `isSubmitting` flag for the loading UI
 * and marks onboarding complete on success.
 *
 * Shared by the UI "Finish" button and the `submit_onboarding` client tool,
 * so the returned string is also used as the tool-call result for the agent.
 */
export async function submitOnboarding(): Promise<string> {
  const store = useOnboardingStore.getState();

  if (!store.validate()) {
    return "Onboarding data is incomplete or invalid. Please correct the highlighted fields before submitting.";
  }

  store.setSubmitting(true);
  try {
    const payload = flattenOnboardingValues(store.values);
    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const detail = await response
        .json()
        .then((d) => d?.error)
        .catch(() => null);
      throw new Error(detail || `Request failed (${response.status})`);
    }

    store.complete();
    useWorkspaceStore.getState().setStatus("completed");
    return "Onboarding submitted and saved successfully.";
  } catch (error) {
    useWorkspaceStore.getState().setStatus("failed");
    return `Failed to save onboarding: ${
      error instanceof Error ? error.message : "unknown error"
    }`;
  } finally {
    store.setSubmitting(false);
  }
}
