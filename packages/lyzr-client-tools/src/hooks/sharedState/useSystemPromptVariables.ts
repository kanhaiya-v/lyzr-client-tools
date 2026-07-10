'use client';

import { useCallback } from 'react';

import { useAppState } from './useAppState';
import { useSubagentStatesScope } from './useSubagentStatesScope';
import { useClientToolsDescription } from '../clientTools/useClientToolsDescription';
import type { ToolCallDescription } from '../../utils/ToolRegistry';

export type SystemPromptVariables = {
  app_state: Record<string, unknown>;
  subagent_states_scope: Record<string, string[]>;
  tool_call_description: ToolCallDescription[];
};

/**
 * Returns a stable getter that assembles the full `system_prompt_variables`
 * payload — `app_state`, `subagent_states_scope`, and `tool_call_description` —
 * in one call. Composed from the individual getters, so you can use those
 * directly if you only need a piece.
 *
 *   const getSystemPromptVariables = useSystemPromptVariables();
 *   sendChatMessage({ …, systemPromptVariables: getSystemPromptVariables() });
 */
export function useSystemPromptVariables(): () => SystemPromptVariables {
  const getAppState = useAppState();
  const getSubagentStatesScope = useSubagentStatesScope();
  const getToolCallDescriptions = useClientToolsDescription();

  return useCallback(
    () => ({
      app_state: getAppState(),
      subagent_states_scope: getSubagentStatesScope(),
      tool_call_description: getToolCallDescriptions(),
    }),
    [getAppState, getSubagentStatesScope, getToolCallDescriptions],
  );
}
