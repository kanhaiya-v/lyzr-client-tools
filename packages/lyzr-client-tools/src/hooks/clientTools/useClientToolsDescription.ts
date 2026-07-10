'use client';

import { useCallback } from 'react';

import { useToolRegistry } from './useToolRegistry';
import type { ToolCallDescription } from '../../utils/ToolRegistry';

/**
 * Returns a stable getter for the current tool descriptions
 * (`tool_call_description`).
 *
 * Imperative by design: call the returned function when you build the request
 * so you always read the latest registered tools — without subscribing or
 * triggering re-renders when tools mount/unmount.
 *
 *   const getToolDescriptions = useClientToolsDescription();
 *   systemPromptVariables.tool_call_description = getToolDescriptions();
 */
export function useClientToolsDescription(): () => ToolCallDescription[] {
  const registry = useToolRegistry();
  return useCallback(() => registry.getToolCallDescriptions(), [registry]);
}
