'use client';

import { useEffect } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';

export type RegisterAppStateOptions = {
  /** Subagents allowed to read this key (feeds `subagent_states_scope`). */
  agents?: string[];
};

/**
 * Register an app-state slice for the lifetime of the calling component.
 *
 * The `getSnapshot` getter is read fresh whenever the request is built, so it
 * should read live state from your store (and return `undefined` to omit the
 * key when the slice isn't relevant). Registration itself is static — no need
 * to re-register when the underlying state changes.
 *
 *   useRegisterAppState("onboarding", () =>
 *     isActive ? getOnboardingSnapshot() : undefined,
 *     { agents: ["customer_onboarding_agent"] });
 */
export function useRegisterAppState(
  key: string,
  getSnapshot: () => unknown,
  options?: RegisterAppStateOptions,
): void {
  const { appState } = useLyzrClientTools();
  const agentsKey = JSON.stringify(options?.agents ?? []);

  useEffect(() => {
    // register() returns its own unregister function — use it as the cleanup.
    return appState.register({ key, getSnapshot, agents: options?.agents });
    // getSnapshot is intentionally omitted: it's read fresh at build time, so a
    // new closure each render must NOT trigger re-registration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appState, key, agentsKey]);
}
