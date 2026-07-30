import { StateBaseline } from './StateBaseline';
import { deepEqual } from './deepEqual';

/**
 * Deep-clone a JSON-serializable slice value for the baseline. Slices are
 * already required to be JSON-serializable (they cross the wire in `app_state`),
 * so a JSON round-trip is a faithful, dependency-free clone. `undefined` (an
 * omitted slice) is preserved as-is.
 *
 * The JSON round-trip also normalizes the value to exactly what the agent
 * receives — notably, keys whose value is `undefined` are dropped (they don't
 * survive serialization). Applying the same normalization to both the baseline
 * and the live value is what makes conflict detection compare like-for-like:
 * clearing e.g. a form error to `undefined` never registers as a change.
 */
function cloneValue(value: unknown): unknown {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}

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
   * Read one slice's current snapshot, by key. Returns `undefined` if the key
   * isn't registered or its getter returns `undefined`. Used for conflict
   * detection at tool-execution time.
   */
  getSliceSnapshot(key: string): unknown {
    const slice = this._slices.find((s) => s.key === key);
    return slice ? slice.getSnapshot() : undefined;
  }

  /**
   * Capture an immutable baseline of the given keys' current values. Each value
   * is deep-cloned so later store mutations can't retroactively change the
   * baseline — that's what makes "did this change since the request was built?"
   * answerable at execution time. Call at request-build time (see
   * `useBeginTurn`); pass the result to `executeClientToolCalls`.
   */
  captureBaseline(keys: readonly string[]): StateBaseline {
    const values = new Map<string, unknown>();
    for (const key of keys) {
      values.set(key, cloneValue(this.getSliceSnapshot(key)));
    }
    return new StateBaseline(values);
  }

  /**
   * Whether a slice's current value differs from its baseline value, compared as
   * the agent sees it. Both sides are JSON-normalized (the baseline at capture,
   * the live value here) before a structural compare, so differences the agent
   * never receives — e.g. a key whose value is `undefined` — are not mistaken
   * for a user edit. Returns `false` for keys the baseline didn't capture.
   */
  changedSince(baseline: StateBaseline, key: string): boolean {
    if (!baseline.has(key)) return false;
    return !deepEqual(baseline.get(key), cloneValue(this.getSliceSnapshot(key)));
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
