'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';
import { INACTIVE_INTERACTION } from '../../utils/InteractionController';

export type ToolInteractionResponder<R = boolean, P = unknown> = {
  /** `true` while an interaction for this key is awaiting a response. */
  show: boolean;
  /** The payload passed to `start(key, payload)` (for rendering the prompt). */
  payload: P | undefined;
  /** Resolve the awaiting Promise (defaults to `true` — confirm sugar). */
  approve: (value?: R) => void;
  /** Resolve the awaiting Promise with an explicit value (input/select). */
  response: (value: R) => void;
  /** Reject the awaiting Promise (the handler's `await` throws). */
  reject: (reason?: unknown) => void;
};

/**
 * Register a UI responder for a keyed interaction and render it reactively.
 *
 * Mount this in the component that draws the prompt (modal, inline panel, …).
 * It registers a consumer for `key` for the component's lifetime, re-renders
 * when a matching interaction starts/ends, and returns the state + settle
 * functions. Pair with `useToolInteraction(key)` on the trigger side.
 *
 *   const { show, payload, approve, reject } = useRegisterToolInteraction("read-payment");
 *   if (!show) return null;
 *   return <Modal>…<button onClick={() => approve()}>Allow</button></Modal>;
 */
export function useRegisterToolInteraction<R = boolean, P = unknown>(
  key: string,
): ToolInteractionResponder<R, P> {
  const { interactions } = useLyzrClientTools();

  // Presence is tracked for the component's lifetime; unmount auto-rejects any
  // still-pending interaction for this key (see InteractionController).
  useEffect(() => interactions.registerConsumer(key), [interactions, key]);

  const snapshot = useSyncExternalStore(
    interactions.subscribe,
    () => interactions.getSnapshot(key),
    () => INACTIVE_INTERACTION,
  );

  const approve = useCallback(
    (value: R = true as R) => interactions.resolve(key, value),
    [interactions, key],
  );
  const response = useCallback(
    (value: R) => interactions.resolve(key, value),
    [interactions, key],
  );
  const reject = useCallback(
    (reason?: unknown) => interactions.reject(key, reason),
    [interactions, key],
  );

  return {
    show: snapshot.active,
    payload: snapshot.payload as P | undefined,
    approve,
    response,
    reject,
  };
}
