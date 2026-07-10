'use client';

import { useCallback } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';

/**
 * Returns a stable getter for `subagent_states_scope` — the map of
 * `{ agent: [appStateKeys…] }` derived from each registered slice's `agents`.
 *
 *   const getSubagentStatesScope = useSubagentStatesScope();
 *   systemPromptVariables.subagent_states_scope = getSubagentStatesScope();
 */
export function useSubagentStatesScope(): () => Record<string, string[]> {
  const { appState } = useLyzrClientTools();
  return useCallback(() => appState.getSubagentStatesScope(), [appState]);
}
