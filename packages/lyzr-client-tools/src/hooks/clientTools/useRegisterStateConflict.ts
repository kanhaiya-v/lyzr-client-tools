'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';
import {
  NO_CONFLICT,
  type StateConflict,
} from '../../utils/ConflictController';

export type StateConflictResponder = {
  /** `true` while a conflict is awaiting the user's decision. */
  show: boolean;
  /** The active conflict (what changed, and what the agent wants to write). */
  conflict: StateConflict | undefined;
  /** Apply the agent's change (run the handler with the agent's args). */
  approve: () => void;
  /** Keep the user's version (skip the handler; tell the agent state changed). */
  reject: () => void;
};

/**
 * Register the UI that resolves app-state conflicts, and render it reactively.
 *
 * Mount this once inside the provider (a modal, an inline banner, …). When a
 * guarded tool is about to overwrite state the user changed mid-request, `show`
 * flips true and `conflict` describes it; call `approve()` to apply the agent's
 * change or `reject()` to keep the user's version. Conflicts are presented one
 * at a time.
 *
 *   const { show, conflict, approve, reject } = useRegisterStateConflict();
 *   if (!show) return null;
 *   return (
 *     <Modal>
 *       <p>The agent wants to update {conflict.changedKeys.join(", ")},
 *          but you changed it.</p>
 *       <button onClick={approve}>Apply the agent's change</button>
 *       <button onClick={reject}>Keep my version</button>
 *     </Modal>
 *   );
 *
 * If no responder is mounted when a conflict occurs, the library keeps the
 * user's version by default — see `ConflictController`.
 */
export function useRegisterStateConflict(): StateConflictResponder {
  const { conflicts } = useLyzrClientTools();

  // Presence is tracked for the component's lifetime; unmount mid-prompt keeps
  // the user's version so a pending handler can't hang (see ConflictController).
  useEffect(() => conflicts.registerConsumer(), [conflicts]);

  const snapshot = useSyncExternalStore(
    conflicts.subscribe,
    conflicts.getSnapshot,
    () => NO_CONFLICT,
  );

  const approve = useCallback(() => conflicts.approve(), [conflicts]);
  const reject = useCallback(() => conflicts.reject(), [conflicts]);

  return {
    show: snapshot.active,
    conflict: snapshot.conflict,
    approve,
    reject,
  };
}
