/**
 * A detected conflict between a guarded app-state slice the agent reasoned from
 * and the value the user has now. Passed to the responder UI so it can show what
 * changed and what the agent wants to do.
 */
export type StateConflict = {
  /** The tool whose handler is about to run. */
  toolName: string;
  /** App-state keys that changed since the request was built. */
  changedKeys: string[];
  /** Value each changed key held when the request was built (the agent's view). */
  base: Record<string, unknown>;
  /** Value each changed key holds now (the user's current edit). */
  current: Record<string, unknown>;
  /** The arguments the agent wants to write. */
  proposedArgs: unknown;
};

/** Render-facing state for the conflict prompt. Stable ref while unchanged. */
export type ConflictSnapshot = {
  active: boolean;
  conflict: StateConflict | undefined;
};

export const NO_CONFLICT: ConflictSnapshot = Object.freeze({
  active: false,
  conflict: undefined,
});

type Waiter = {
  conflict: StateConflict;
  /** `true` = apply the agent's change, `false` = keep the user's version. */
  resolve: (applyAgent: boolean) => void;
};

/**
 * Serializes app-state conflicts into a single human-in-the-loop prompt.
 *
 * A guard calls `request(conflict)` and awaits a boolean: `true` to apply the
 * agent's write, `false` to keep the user's version. Conflicts queue, so a batch
 * of tool calls that each conflict is resolved one prompt at a time.
 *
 * Safety default: if no responder UI is mounted — or it unmounts mid-prompt, or
 * the session is reset — requests resolve `false` (keep the user's edit). A user
 * change is never silently overwritten.
 *
 * Shares the `subscribe`/`getSnapshot` shape used by `useSyncExternalStore`.
 */
export class ConflictController {
  private queue: Waiter[] = [];
  private active: Waiter | null = null;
  private snapshot: ConflictSnapshot = NO_CONFLICT;
  private consumers = 0;
  private listeners = new Set<() => void>();

  /** Subscribe to changes. Arrow field so it can be passed to React detached. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Current render state (stable ref while unchanged). */
  getSnapshot = (): ConflictSnapshot => this.snapshot;

  /**
   * Mark that a responder UI is mounted. Returns an unregister function; if the
   * last responder unmounts while a prompt is active, that prompt resolves to
   * "keep the user's version" so a pending handler can't hang.
   */
  registerConsumer(): () => void {
    this.consumers += 1;
    this.pump();
    return () => {
      this.consumers -= 1;
      if (this.consumers <= 0 && this.active) this.settle(false);
    };
  }

  /** Whether any responder UI is currently mounted. */
  hasConsumer(): boolean {
    return this.consumers > 0;
  }

  /**
   * Ask the user to resolve a conflict. Resolves `true` to apply the agent's
   * change, `false` to keep the user's version. Queues behind any active prompt.
   */
  request(conflict: StateConflict): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.queue.push({ conflict, resolve });
      this.pump();
    });
  }

  /** Apply the agent's change for the active conflict. */
  approve(): void {
    this.settle(true);
  }

  /** Keep the user's version for the active conflict. */
  reject(): void {
    this.settle(false);
  }

  /** Resolve every active/queued conflict by keeping the user's version. */
  cancelAll(): void {
    if (this.active) this.settle(false);
    while (this.queue.length) this.queue.shift()!.resolve(false);
  }

  /** Promote the next queued conflict to active (or auto-resolve if no UI). */
  private pump(): void {
    if (this.active || this.queue.length === 0) return;
    if (this.consumers <= 0) {
      // No UI to ask → safe default: keep the user's version for all queued.
      while (this.queue.length) this.queue.shift()!.resolve(false);
      return;
    }
    this.active = this.queue.shift()!;
    this.snapshot = { active: true, conflict: this.active.conflict };
    this.emit();
  }

  private settle(applyAgent: boolean): void {
    const waiter = this.active;
    if (!waiter) return;
    this.active = null;
    this.snapshot = NO_CONFLICT;
    // Hide the prompt before resuming the awaiting guard.
    this.emit();
    waiter.resolve(applyAgent);
    this.pump();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}
