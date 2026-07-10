'use client';

import { useCallback, useSyncExternalStore } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';

export type ToolInteractionTrigger<R = boolean, P = unknown> = {
  /**
   * Begin the interaction and resolve with the value the UI responds with.
   * Rejects if no responder is mounted for the key, or one is already running.
   * Capture this in a tool handler and `await` it to pause the round-trip.
   */
  start: (payload?: P) => Promise<R>;
  /** Reject the pending interaction for this key (if any). */
  cancel: (reason?: unknown) => void;
  /** `true` while an interaction for this key is in progress. */
  isActive: boolean;
};

/**
 * Trigger a keyed interaction from the producer side (usually a tool handler).
 *
 *   const { start } = useToolInteraction("read-payment");
 *   // inside a tool handler:
 *   const granted = await start({ message: "Read payment details?" });
 *
 * The returned `start` is stable, so capturing it in a handler closure is safe.
 * A responder must be mounted via `useRegisterToolInteraction(key)` or `start`
 * rejects immediately.
 */
export function useToolInteraction<R = boolean, P = unknown>(
  key: string,
): ToolInteractionTrigger<R, P> {
  const { interactions } = useLyzrClientTools();

  const isActive = useSyncExternalStore(
    interactions.subscribe,
    () => interactions.getSnapshot(key).active,
    () => false,
  );

  const start = useCallback(
    (payload?: P) => interactions.start<R>(key, payload),
    [interactions, key],
  );
  const cancel = useCallback(
    (reason?: unknown) => interactions.reject(key, reason),
    [interactions, key],
  );

  return { start, cancel, isActive };
}
