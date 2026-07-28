# App-state concurrency guards — design

## Problem

The library shares live UI state with the agent (`app_state`) and lets the agent
write state back through tool handlers. Between the moment a request is built
(t₀, when `getSystemPromptVariables()` reads the state the agent will see) and
the moment the agent's tool call executes (t₂), the **user can edit that same
state**. The agent reasoned from the t₀ snapshot, so its write silently
overwrites the user's edit — a lost update — and its reasoning is stale.

## Goal

Detect, at execution time, that guarded state changed since the request was
built, and resolve the conflict through the existing human-in-the-loop flow:
the user picks **Keep mine** or **Apply the agent's change**. The decision is
applied to both the local store (the write) and the tool result sent back to the
agent (so stale reasoning is corrected on its next turn).

## Non-goals (YAGNI)

Automatic field-level merge, CRDTs, optimistic rollback, multi-turn UI locking.
The binary decision leaves a clean seam for a future merge strategy without an
API break, but merge is not built.

## Approach: guarded tools + per-turn baseline (snapshot & compare)

### Key alignment

A tool's `guards` are **the same keys** used to register app-state slices via
`useRegisterAppState(key, …)` — the keys the agent sees under `app_state`. So a
guard reads: *"if the state the agent was shown under this key changed before
its write landed, that's a conflict."* Only app-state-registered keys are
guardable; state the agent never saw cannot have an agent-side conflict.

### API (all additive, backward-compatible)

- `LyzrClientTool.guards?: string[]` — app-state keys the tool depends on/writes.
- `useBeginTurn(): () => StateBaseline` — call at request-build time; structurally
  clones the current value of every guarded key (union of all tools' `guards`).
- `executeClientToolCalls(calls, { baseline })` — optional baseline enables guarding.
- `useRegisterStateConflict(): { show, conflict, approve, reject }` — the responder.
  `approve` = apply the agent's change; `reject` = keep the user's version.

### Data flow

1. **Build:** `beginTurn()` → clone guarded keys into `baseline`; send request.
2. **t₁:** user edits the store.
3. **Execute** `executeClientToolCalls(calls, { baseline })`: per call, if the tool
   has `guards` and a baseline exists, deep-compare each guarded key's baseline
   value to its current value.
   - unchanged → run the handler (today's behavior);
   - changed → `conflicts.request({ toolName, changedKeys, base, current, proposedArgs })`
     and await a boolean:
     - `true` (approve) → run the handler with the agent's args;
     - `false` (reject) → skip the handler, return a **stale-notice** tool result.
4. Results returned in input order — existing contract unchanged.

Stale-notice content (JSON string) — this fixes the stale-reasoning half:

```json
{ "status": "aborted_state_changed", "changed": ["onboarding"],
  "message": "The user changed `onboarding` after this was requested…",
  "current": { "onboarding": { "…": "fresh value" } } }
```

### Resolution mechanics

The library never writes the store directly — resolution only decides whether
(and with which args) to invoke the tool's own handler.

- **ConflictController** serializes conflicts onto one prompt via a queue, so a
  batch with several conflicts is resolved one at a time (mirrors
  `InteractionController`'s snapshot/subscribe shape for `useSyncExternalStore`).
- **Safe default:** if no responder is mounted (or it unmounts mid-prompt, or
  the session cancels), `request` resolves `false` → keep the user's version and
  tell the agent. Never silently clobber a user edit.

### Detection semantics

Deep structural equality (`deepEqual`) over JSON-serializable slice values.
Slice-level granularity: editing a different field of a guarded slice still
counts (conservative). `undefined ↔ defined` counts as changed; editing back to
the original value does not. Field-level (dot-path) guards are a possible future
extension.

### Edge cases

No baseline → guarding off. A `guards` key with no registered slice → dev-only
warning; it cannot be guarded, handler runs. Overlapping turns each carry their
own baseline, so they're independent. Read-only tools simply omit `guards`.

## Testing

- Unit: `deepEqual`; `captureBaseline` clones only guarded keys and is immune to
  later mutation; equal/unequal/undefined transitions.
- Guard layer: no baseline → passthrough; unchanged → runs; changed → conflict
  with correct payload; approve/reject outcomes; missing responder → keep-mine;
  multiple conflicts queued; input order preserved.
- Integration (demo): onboarding — send, edit the form mid-flight, let the agent
  call `update_onboarding_form`, assert the prompt appears and both paths behave.

## Rollout (per AGENTS.md)

Package README "Concurrency & conflicts" section + API entries; in-app docs page
+ nav item; **minor version bump → 0.3.0**; demo wiring on the Frontend Tool
Calls onboarding flow.
