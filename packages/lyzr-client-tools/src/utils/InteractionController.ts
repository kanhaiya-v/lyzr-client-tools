/**
 * Public, render-facing state of an interaction for one key. Kept minimal and
 * immutable: `getSnapshot` returns a *stable* reference while nothing changes
 * (the shared `INACTIVE`) and a fresh object only while active — which is what
 * `useSyncExternalStore` requires to avoid missed updates / render loops.
 */
export type ToolInteractionSnapshot = {
  active: boolean;
  payload: unknown;
};

export const INACTIVE_INTERACTION: ToolInteractionSnapshot = Object.freeze({
  active: false,
  payload: undefined,
});

type PendingSettle = {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
};

/**
 * Bridges imperative tool handlers with declarative UI for human-in-the-loop
 * tool calls. A handler calls `start(key)` and awaits the returned Promise; a
 * component bound to the same key renders, then settles it via
 * `resolve`/`reject`. One in-flight interaction per key.
 */
export class InteractionController {
  private snapshots = new Map<string, ToolInteractionSnapshot>();
  private pending = new Map<string, PendingSettle>();
  private consumers = new Map<string, number>();
  private listeners = new Set<() => void>();

  /** Subscribe to any change. Arrow field so it can be passed to React detached. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Current render state for a key (stable ref while unchanged). */
  getSnapshot = (key: string): ToolInteractionSnapshot =>
    this.snapshots.get(key) ?? INACTIVE_INTERACTION;

  /**
   * Mark that a UI consumer for `key` is mounted. Returns an unregister
   * function; if the last consumer unmounts while an interaction is still
   * pending, that Promise is rejected so the caller can't hang forever.
   */
  registerConsumer(key: string): () => void {
    this.consumers.set(key, (this.consumers.get(key) ?? 0) + 1);
    return () => {
      const next = (this.consumers.get(key) ?? 1) - 1;
      this.consumers.set(key, next);
      if (next <= 0 && this.pending.has(key)) {
        this.reject(key, new Error(`Interaction "${key}" UI unmounted.`));
      }
    };
  }

  /** Whether any UI consumer is currently registered for `key`. */
  hasConsumer(key: string): boolean {
    return (this.consumers.get(key) ?? 0) > 0;
  }

  /**
   * Begin an interaction for `key` and resolve with the value the UI responds
   * with. Rejects immediately if no UI is mounted for the key, or if an
   * interaction for that key is already in progress.
   */
  start<R>(key: string, payload?: unknown): Promise<R> {
    if (!this.hasConsumer(key)) {
      return Promise.reject(
        new Error(`No interaction UI registered for "${key}".`),
      );
    }
    if (this.pending.has(key)) {
      return Promise.reject(
        new Error(`Interaction "${key}" already in progress.`),
      );
    }
    return new Promise<R>((resolve, reject) => {
      this.pending.set(key, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.snapshots.set(key, { active: true, payload });
      this.emit();
    });
  }

  /** Settle the pending interaction for `key` with a value. */
  resolve(key: string, value?: unknown): void {
    this.settle(key, 'resolve', value);
  }

  /** Reject the pending interaction for `key`. */
  reject(key: string, reason?: unknown): void {
    this.settle(key, 'reject', reason);
  }

  /** Reject every pending interaction (e.g. on session reset). */
  cancelAll(reason?: unknown): void {
    for (const key of [...this.pending.keys()]) {
      this.reject(key, reason ?? new Error('Interaction cancelled.'));
    }
  }

  private settle(key: string, how: 'resolve' | 'reject', value?: unknown): void {
    const entry = this.pending.get(key);
    if (!entry) return; // already settled / never started — no-op
    this.pending.delete(key);
    this.snapshots.set(key, INACTIVE_INTERACTION);
    // Update UI (hide) before resuming the awaiting handler.
    this.emit();
    if (how === 'resolve') entry.resolve(value);
    else entry.reject(value);
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
