'use client';

import { useCallback } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';
import type { StateBaseline } from '../../utils/StateBaseline';

/**
 * Returns a stable function that captures a per-turn app-state baseline.
 *
 * Call it at request-build time (right before you send the request) and pass the
 * result to `executeClientToolCalls(calls, { baseline })`. It snapshots the
 * current value of every app-state key any registered tool `guards`, so the
 * library can detect whether the user changed that state while the request was
 * in flight and, if so, resolve the conflict before the agent's write lands.
 *
 *   const beginTurn = useBeginTurn();
 *   const baseline = beginTurn();
 *   const res = await sendToAgent({ system_prompt_variables: getSystemPromptVariables() });
 *   // …later, when the agent replies with tool calls:
 *   const results = await executeClientToolCalls(res.tool_calls, { baseline });
 *
 * Tools without `guards` (and providers with no guarded tools) make this a
 * no-op — the baseline is empty and execution is unchanged.
 */
export function useBeginTurn(): () => StateBaseline {
  const { registry, appState } = useLyzrClientTools();

  return useCallback(() => {
    const guardedKeys = registry.getGuardedKeys();

    if (process.env.NODE_ENV !== 'production') {
      const known = new Set(appState.slices.map((s) => s.key));
      for (const key of guardedKeys) {
        if (!known.has(key)) {
          console.warn(
            `[lyzr-client-tools] A tool guards app-state key "${key}", but no ` +
              `slice is registered under that key (via useRegisterAppState). It ` +
              `can't be guarded — check for a typo or a missing registration.`,
          );
        }
      }
    }

    return appState.captureBaseline(guardedKeys);
  }, [registry, appState]);
}
