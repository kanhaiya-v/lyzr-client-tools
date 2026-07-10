'use client';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';
import { ToolRegistry } from '../../utils/ToolRegistry';

/**
 * Access the `ToolRegistry` from the nearest <LyzrClientToolsProvider>.
 * Builds on `useLyzrClientTools`, so it inherits the same out-of-provider guard.
 */
export function useToolRegistry(): ToolRegistry {
  return useLyzrClientTools().registry;
}
