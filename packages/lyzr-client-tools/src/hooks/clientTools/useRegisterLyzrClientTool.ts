import { useEffect } from 'react';
import { LyzrClientTool } from '../../utils';
import { useToolRegistry } from './useToolRegistry';

/**
 * Register a client tool for the lifetime of the calling component.
 * Registers on mount, unregisters on unmount, and re-registers only when the
 * tool's name/group or the provided `deps` change.
 *
 * Note: the handler is captured at registration time. If your handler closes
 * over reactive values (props/state) rather than reading them fresh (e.g. via
 * a store's getState), list those values in `deps` so the tool re-registers.
 */
export function useRegisterLyzrClientTool<
  T extends Record<string, unknown> = Record<string, unknown>,
>(tool: LyzrClientTool<T>, deps: ReadonlyArray<unknown> = []): void {
  const registry = useToolRegistry();

  useEffect(() => {
    registry.register(tool);

    return () => {
      registry.unregister(tool.name, tool.groupName);
    };
    // Re-register only when the tool identity or explicit deps change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, tool.name, tool.groupName, JSON.stringify(deps)]);
}
