# lyzr-client-tools

Headless React bindings for building **client-side tools** that a [Lyzr](https://www.lyzr.ai) agent can call.

It gives you a reactive tool **registry**, **Standard-Schema** typed parameters, generation of the exact **payloads** Lyzr expects (`client_tools`, `tool_call_description`, `app_state`, `subagent_states_scope`), tool-call **execution**, **shared app state**, **human-in-the-loop**, and a config-driven **list-tool builder** — while leaving the network entirely to you. The library manages tools; you own transport (chat API, stream API, or a proxy).

```bash
npm install lyzr-client-tools zod
```

> Peer deps: `react` and `react-dom` v19. A [Standard Schema](https://standardschema.dev) library (Zod v4+, Valibot v1+, or ArkType v2+) is used to type tool parameters — Zod is the easiest choice.

---

## Quick start

**1. Wrap your app in the provider.** Each provider owns its own registry + interaction controller.

```tsx
"use client";
import { LyzrClientToolsProvider } from "lyzr-client-tools";

export function Providers({ children }: { children: React.ReactNode }) {
  return <LyzrClientToolsProvider>{children}</LyzrClientToolsProvider>;
}
```

**2. Register a tool** anywhere inside the provider.

```tsx
import { z } from "zod";
import { useRegisterLyzrClientTool } from "lyzr-client-tools";

export function ThemeTools() {
  useRegisterLyzrClientTool({
    name: "set_theme",
    type: "function",
    description: "Switch the app between light and dark mode.",
    parameters: z.object({
      mode: z.enum(["light", "dark"]).describe("The theme to apply"),
    }),
    handler: ({ mode }) => {
      document.documentElement.dataset.theme = mode;
      return `Theme set to ${mode}.`;
    },
  });

  return null; // a headless registrar renders nothing
}
```

**3. Expose tools and run tool calls** with your own fetch.

```tsx
const getClientTools = useClientToolsSchema();
const executeClientToolCalls = useExecuteClientToolCalls();

const res = await sendToAgent({ message, client_tools: getClientTools() });

if (res.tool_calls?.length) {
  const results = await executeClientToolCalls(res.tool_calls);
  await sendToAgent({ messages: [...history, ...results] });
}
```

---

## API

### `<LyzrClientToolsProvider>`

Context provider. Takes only `children`; builds a fresh `ToolRegistry`, `InteractionController`, and `AppStateRegistry` per instance. Every hook reads from the nearest provider.

### `useLyzrClientTools()`

Low-level accessor → `{ registry, interactions, appState }`. Throws outside a provider.

### `useToolRegistry(): ToolRegistry`

The provider's registry. Key methods:

| Method | Description |
| --- | --- |
| `register(tool)` | Add a tool (throws on duplicate name + group). |
| `unregister(name, group?)` | Remove a tool. |
| `getTool(name, group?)` | Look up one tool. |
| `tools` | All registered tools (readonly). |
| `getToolSchemas()` | Every tool as OpenAI-format `client_tools`. |
| `getToolCallDescriptions()` | Every tool as a compact `{ name, description, input_schema }`. |
| `execute(name, args, group?)` | Run a tool's handler; rejects if not registered. |
| `subscribe(fn)` / `getVersion()` | Change notification / monotonic version. |

### `useRegisterLyzrClientTool<T>(tool, deps?)`

Register a tool for the component's lifetime (added on mount, removed on unmount; re-registers when name/group or `deps` change).

```ts
type LyzrClientTool<T = Record<string, unknown>> = {
  name: string;
  type: "function";
  description: string;
  parameters?: StandardSchemaV1<unknown, T>; // Zod / Valibot / ArkType
  handler: (args: T) => unknown | Promise<unknown>;
  groupName?: string;
};
```

The schema's output type flows into `handler`, so `args` is fully typed. Field `.describe()` calls become descriptions in the schema the agent sees.

### `useClientToolsSchema(): () => ClientToolSchema[]`

Stable getter for the OpenAI-format `client_tools` array. Call it at request time to read the currently-registered tools.

### `useClientToolsDescription(): () => ToolCallDescription[]`

Stable getter for compact `{ name, description, input_schema }` entries — good for `system_prompt_variables.tool_call_description`.

### `useExecuteClientToolCalls(): (calls: LyzrToolCall[]) => Promise<LyzrToolResult[]>`

Parse arguments, run each tool via the registry, and return Lyzr tool-result messages **in input order**. Calls run concurrently; a failing tool yields an error-message result instead of rejecting the batch.

```ts
type LyzrToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

type LyzrToolResult = {
  role: "tool";
  tool_call_id: string;
  name: "local_tool";
  content: string; // handler return, coerced to a string
};
```

Return coercion: `string` → used as-is · object → `JSON.stringify` · `null`/`undefined` → generic success · thrown error → the error message (batch continues).

---

## Shared state

Give the agent live context about your UI. Components register named slices; the library assembles them into the `app_state` and `subagent_states_scope` Lyzr expects, read fresh on every request. Store-agnostic — you provide getters.

### `useRegisterAppState(key, getSnapshot, options?)`

Register a slice for the component's lifetime. The getter is read at request-build time (so read live state, and return `undefined` to omit the key). `options.agents` scopes the slice to subagents.

```tsx
useRegisterAppState("workflow", () => getWorkspaceSnapshot());

useRegisterAppState(
  "onboarding",
  () => (isOnboarding() ? getOnboardingSnapshot() : undefined),
  { agents: ["customer_onboarding_agent"] },
);
```

### `useAppState(): () => Record<string, unknown>`

Stable getter for `app_state` — each slice's live snapshot (undefined omitted).

### `useSubagentStatesScope(): () => Record<string, string[]>`

Stable getter for `subagent_states_scope` — `{ agent: [keys…] }`, inverted from each slice's `agents`.

### `useSystemPromptVariables(): () => SystemPromptVariables`

Convenience getter that assembles the whole payload in one call: `{ app_state, subagent_states_scope, tool_call_description }`.

```tsx
const getSystemPromptVariables = useSystemPromptVariables();
await sendToAgent({ message, system_prompt_variables: getSystemPromptVariables() });
```

The underlying `AppStateRegistry` (via `useLyzrClientTools().appState`) exposes `register(slice)`, `getAppState()`, `getSubagentStatesScope()`, and `slices` if you need them directly.

---

## Building list tools

`createListTool` builds a ready-to-register tool for listing a collection with agent-supplied filters, sorting, and pagination — from a field spec. Declare the queryable fields once; the parameter schema and the filter/sort/paginate handler are generated (no schema library needed).

```tsx
import { useRegisterLyzrClientTool, createListTool } from "lyzr-client-tools";

const RFQ_STATUS = ["draft", "rfq_sent", "in_negotiation", "awarded"] as const;

useRegisterLyzrClientTool(
  createListTool({
    name: "list_rfqs",
    description: "List procurement RFQs with optional filters.",
    source: getRfqs, // () => T[] | Promise<T[]>
    fields: [
      { key: "status",   path: "status",            type: "enum", enum: RFQ_STATUS },
      { key: "supplier", path: "bid.supplier.name", type: "string", match: "contains" },
      { key: "category", path: "items[].category",  type: "string", match: "contains" },
      { key: "created",  path: "created_at",        type: "date",   match: "range" },
    ],
    sortable: ["created_at", "title"],
    project: (r) => ({ id: r.id, title: r.title, status: r.status }),
    onResults: (rows) => renderTable(rows), // optional: push to your UI
  }),
);
```

- **`path`** is a dot path into each row and supports `[]` to fan out arrays — a match succeeds if any element qualifies (`items[].category`, `bid.supplier.name`).
- **`match`**: `eq` · `contains` · `range` (generates `<key>_from`/`<key>_to`) · `in`. Defaults: string→contains, number/date→range, enum/boolean→eq.
- The handler returns `{ total, offset, returned, results }` as a JSON string. Filtering runs over `source()` in memory; for large datasets, translate the params into a backend query inside `source`.

---

## Human-in-the-loop

Pause a tool call on a Promise, render your own UI, and resume with the user's response. Two hooks, bridged by a `key`.

### `useToolInteraction<R>(key): { start, cancel, isActive }`

Producer side — capture `start` in a handler and `await` it.

```tsx
const { start } = useToolInteraction("submit-confirm");

useRegisterLyzrClientTool({
  name: "submit_onboarding",
  type: "function",
  description: "Submit onboarding after the user confirms.",
  handler: async () => {
    try {
      await start({ message: "Submit this onboarding?" }); // parks until answered
    } catch {
      return "User cancelled submission.";
    }
    return submitOnboarding();
  },
});
```

### `useRegisterToolInteraction<R, P>(key): { show, payload, approve, response, reject }`

Consumer side — mount in the component that renders the prompt.

```tsx
function SubmitConfirm() {
  const { show, payload, approve, reject } =
    useRegisterToolInteraction("submit-confirm");
  if (!show) return null;

  return (
    <Modal>
      <p>{payload.message}</p>
      <button onClick={() => approve()}>Submit</button>
      <button onClick={() => reject()}>Cancel</button>
    </Modal>
  );
}
```

Notes:

- **A responder must be mounted** for a key or `start` rejects immediately (never hangs). One interaction per key at a time.
- On teardown, call `cancel()` or `interactions.cancelAll()` so parked Promises reject. A responder that unmounts mid-prompt auto-rejects its pending interaction.

---

## Design

- **Lyzr-format aware, transport-independent.** The library produces the payloads Lyzr expects and consumes the tool calls it emits — but never fetches. You control chat vs. stream vs. proxy, history, and the round-trip loop.
- **Headless.** No UI is shipped; you render everything (including HITL prompts).
- **Per-provider isolation.** Each `LyzrClientToolsProvider` owns its own registry and interaction controller.

## License

MIT
