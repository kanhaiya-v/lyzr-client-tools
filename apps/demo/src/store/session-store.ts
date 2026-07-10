import { create } from "zustand";

import { useChatStore } from "@/features/chat/store/chat-store";
import { useOnboardingStore } from "@/features/frontend-tools/store/onboarding-store";

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

/**
 * Holds the chat `session_id`. The store is in-memory only, so the id is
 * generated fresh on every page load (a refresh starts a new session) and
 * stays stable for the lifetime of that session.
 */
type SessionStore = {
  sessionId: string;
  regenerate: () => void;
};

export const useSessionStore = create<SessionStore>((set) => ({
  sessionId: createSessionId(),
  regenerate: () => set({ sessionId: createSessionId() }),
}));

/**
 * Start a fresh session: new session id + reset chat transcript and
 * onboarding state. Used by the "New session" CTA.
 */
export function startNewSession(): void {
  useSessionStore.getState().regenerate();
  useChatStore.getState().reset();
  useOnboardingStore.getState().reset();
}

if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
  // Dev affordance: inspect the session from the console, e.g.
  //   session.getState().sessionId
  (window as unknown as { session: typeof useSessionStore }).session =
    useSessionStore;
}
