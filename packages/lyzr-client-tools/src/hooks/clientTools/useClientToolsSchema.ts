'use client';

import { useCallback } from 'react';

import { useToolRegistry } from './useToolRegistry';
import type { ClientToolSchema } from '../../utils/ToolRegistry';

/**
 * Returns a stable getter for the current client-tool schemas (`client_tools`).
 *
 * Imperative by design: call the returned function at the moment you build the
 * request so you always read the latest registered tools — without subscribing
 * or triggering re-renders when tools mount/unmount.
 *
 *   const getClientTools = useClientToolsSchema();
 *   sendChatMessage({ message, clientTools: getClientTools() });
 */
export function useClientToolsSchema(): () => ClientToolSchema[] {
  const registry = useToolRegistry();
  return useCallback(() => registry.getToolSchemas(), [registry]);
}
