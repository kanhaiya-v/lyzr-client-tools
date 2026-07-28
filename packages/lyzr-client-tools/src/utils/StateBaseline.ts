/**
 * An immutable snapshot of guarded app-state values, captured when an agent
 * request is built. Comparing a slice's current value against its baseline
 * value detects whether the user changed it while the request was in flight.
 *
 * Values are deep-cloned at capture time (see `AppStateRegistry.captureBaseline`)
 * so later store mutations can't retroactively change what the baseline holds.
 */
export class StateBaseline {
  constructor(private readonly values: ReadonlyMap<string, unknown>) {}

  /** Keys captured in this baseline (the guarded app-state keys). */
  get keys(): string[] {
    return [...this.values.keys()];
  }

  /** Whether this baseline captured a value for `key`. */
  has(key: string): boolean {
    return this.values.has(key);
  }

  /** The (cloned) value `key` held when the request was built. */
  get(key: string): unknown {
    return this.values.get(key);
  }
}
