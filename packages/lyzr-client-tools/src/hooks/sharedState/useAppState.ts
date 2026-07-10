'use client';

import { useCallback } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';

/**
 * Returns a stable getter for the current `app_state` — each registered slice's
 * live snapshot, keyed by its key (slices returning `undefined` are omitted).
 *
 * Imperative by design: call it when you build the request so it always reads
 * the latest state.
 *
 *   const getAppState = useAppState();
 *   systemPromptVariables.app_state = getAppState();
 */
export function useAppState(): () => Record<string, unknown> {
  const { appState } = useLyzrClientTools();
  return useCallback(() => appState.getAppState(), [appState]);
}
