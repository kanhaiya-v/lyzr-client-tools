/**
 * A named slice of app state shared with the agent via `system_prompt_variables`.
 */
export type AppStateSlice = {
  /** Key this slice appears under in `app_state` (e.g. "onboarding"). */
  key: string;
  /**
   * Live reader for this slice's state. Called at build time, so it should read
   * fresh from your store. Return `undefined` to omit the key (e.g. when the
   * slice isn't currently relevant).
   */
  getSnapshot: () => unknown;
  /** Subagents allowed to read this key (feeds `subagent_states_scope`). */
  agents?: string[];
};

type Listener = () => void;

/**
 * Registry for app-state slices shared with the agent. Framework- and
 * store-agnostic: consumers register a `getSnapshot` getter (reading whatever
 * store they use), and the registry assembles `app_state` +
 * `subagent_states_scope` on demand.
 */
export class AppStateRegistry {
  private _slices: AppStateSlice[] = [];

  private _version = 0;
  private _listeners = new Set<Listener>();

  /** Register a slice. Returns an unregister function. Throws on duplicate key. */
  register(slice: AppStateSlice): () => void {
    if (this._slices.some((s) => s.key === slice.key)) {
      throw new Error(`App-state slice "${slice.key}" already registered.`);
    }
    this._slices.push(slice);
    this.emit();
    return () => this.unregister(slice.key);
  }

  unregister(key: string): void {
    const next = this._slices.filter((s) => s.key !== key);
    if (next.length === this._slices.length) return;
    this._slices = next;
    this.emit();
  }

  get slices(): Readonly<AppStateSlice[]> {
    return this._slices;
  }

  /**
   * Build `app_state`: each slice's live snapshot, keyed by `key`. Slices whose
   * getter returns `undefined` are omitted.
   */
  getAppState(): Record<string, unknown> {
    const appState: Record<string, unknown> = {};
    for (const slice of this._slices) {
      const value = slice.getSnapshot();
      if (value !== undefined) appState[slice.key] = value;
    }
    return appState;
  }

  /**
   * Build `subagent_states_scope`: invert the slices' `agents` into
   * `{ agent: [keys…] }`. Slices without `agents` are global (not scoped).
   */
  getSubagentStatesScope(): Record<string, string[]> {
    const scope: Record<string, string[]> = {};
    for (const slice of this._slices) {
      for (const agent of slice.agents ?? []) {
        (scope[agent] ??= []).push(slice.key);
      }
    }
    return scope;
  }

  /** Subscribe to registry changes. Returns an unsubscribe function. */
  subscribe(listener: Listener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /** Monotonic version, bumped on every change. */
  getVersion(): number {
    return this._version;
  }

  private emit(): void {
    this._version += 1;
    for (const listener of this._listeners) listener();
  }
}
