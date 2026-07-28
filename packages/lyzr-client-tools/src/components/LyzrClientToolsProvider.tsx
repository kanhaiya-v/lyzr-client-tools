'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { ToolRegistry } from '../utils/ToolRegistry';
import { InteractionController } from '../utils/InteractionController';
import { AppStateRegistry } from '../utils/AppStateRegistry';
import { ConflictController } from '../utils/ConflictController';

export type LyzrClientToolsContextValue = {
  /** This provider instance's tool registry. */
  registry: ToolRegistry;
  /** Human-in-the-loop interaction controller for this provider instance. */
  interactions: InteractionController;
  /** App-state registry (shared with the agent via system_prompt_variables). */
  appState: AppStateRegistry;
  /** App-state conflict controller (user-vs-agent write resolution). */
  conflicts: ConflictController;
};

// Kept module-private on purpose — consumers use `useLyzrClientTools`
// (or `useToolRegistry`) rather than touching the raw context.
const LyzrClientToolsContext =
  createContext<LyzrClientToolsContextValue | null>(null);

export type LyzrClientToolsProviderProps = {
  children: ReactNode;
};

/**
 * Top-level provider that creates its own `ToolRegistry` and shares it via
 * context with all descendants. Each provider instance owns a fresh registry.
 */
export function LyzrClientToolsProvider({
  children,
}: LyzrClientToolsProviderProps) {
  const value = useMemo<LyzrClientToolsContextValue>(
    () => ({
      registry: new ToolRegistry(),
      interactions: new InteractionController(),
      appState: new AppStateRegistry(),
      conflicts: new ConflictController(),
    }),
    [],
  );

  return (
    <LyzrClientToolsContext.Provider value={value}>
      {children}
    </LyzrClientToolsContext.Provider>
  );
}

/**
 * Consume the LyzrClientTools context. Throws a clear error if used outside a
 * <LyzrClientToolsProvider>.
 */
export function useLyzrClientTools(): LyzrClientToolsContextValue {
  const context = useContext(LyzrClientToolsContext);

  if (context === null) {
    throw new Error(
      'useLyzrClientTools must be used within a <LyzrClientToolsProvider>. ' +
        'Wrap your app (or the relevant subtree) with <LyzrClientToolsProvider>.',
    );
  }

  return context;
}
