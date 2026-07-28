import type { StandardSchemaV1 } from '@standard-schema/spec';
import {
  toInputSchema,
  toToolParameters,
  type JsonSchemaObject,
} from './standard-schema';

/** Infer the output (parsed) type of a Standard Schema. */
export type InferSchemaOutput<S> =
  S extends StandardSchemaV1<any, infer Output> ? Output : never;

export interface LyzrClientTool<
  T extends Record<string, unknown> = Record<string, unknown>,
> {
  name: string;
  description: string;
  type: 'function';
  /**
   * Tool parameters as a Standard Schema (Zod, Valibot, ArkType, …).
   * Converted to JSON Schema for the agent via `toToolParameters`.
   */
  parameters?: StandardSchemaV1<any, T>;
  /** Called with the (parsed) arguments when the agent invokes the tool. */
  handler: (args: T) => unknown | Promise<unknown>;
  groupName?: string;
  /**
   * App-state keys (as registered via `useRegisterAppState`) this tool reads or
   * writes. When a turn baseline is passed to `executeClientToolCalls`, the
   * library compares these keys against the baseline before running the handler;
   * if any changed since the request was built, execution pauses for conflict
   * resolution (see `ConflictController`). Omit for tools that don't touch
   * shared state.
   */
  guards?: string[];
}

/** OpenAI-format tool schema (what gets sent to the agent as `client_tools`). */
export type ClientToolSchema = {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: JsonSchemaObject;
  };
};

/** Compact tool description (sent as `tool_call_description`). */
export type ToolCallDescription = {
  name: string;
  description: string;
  input_schema: Record<string, string>;
};

/** A tool call as emitted by the Lyzr chat/stream API. */
export type LyzrToolCall = {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
};

/** A tool-result message to send back to the agent (Lyzr `messages` schema). */
export type LyzrToolResult = {
  role: 'tool';
  tool_call_id: string;
  name: string;
  content: string;
};

type Listener = () => void;

/**
 * Registry for client-side tools exposed to an LLM agent.
 */
export class ToolRegistry {
  private _tools: LyzrClientTool[] = [];

  // Change tracking for reactive consumers (e.g. useSyncExternalStore).
  private _version = 0;
  private _listeners = new Set<Listener>();

  register<T extends Record<string, unknown>>(tool: LyzrClientTool<T>): void {
    const existingToolIndex = this._tools.findIndex(
      (t) => t.name === tool.name && t.groupName === tool.groupName,
    );

    if (existingToolIndex !== -1)
      throw new Error(
        `Tool ${tool.name} already registered in group ${tool.groupName}`,
      );

    // Stored type-erased: the registry holds heterogeneous tools, but each
    // tool's own handler/parameters stay in sync via the generic entry point.
    this._tools.push(tool as unknown as LyzrClientTool);
    this.emit();
  }

  unregister(name: string, groupName?: string): void {
    const next = this._tools.filter(
      (tool) => !(tool.name === name && tool.groupName === groupName),
    );
    if (next.length === this._tools.length) return;
    this._tools = next;
    this.emit();
  }

  getTool(name: string, groupName?: string): LyzrClientTool | undefined {
    return this._tools.find(
      (tool) => tool.name === name && tool.groupName === groupName,
    );
  }

  get tools(): Readonly<LyzrClientTool[]> {
    return this._tools;
  }

  /**
   * Union of every registered tool's `guards` keys — the app-state keys that
   * need a baseline captured for conflict detection. Used by `useBeginTurn`.
   */
  getGuardedKeys(): string[] {
    const keys = new Set<string>();
    for (const tool of this._tools) {
      for (const key of tool.guards ?? []) keys.add(key);
    }
    return [...keys];
  }

  /** All registered tools as OpenAI-format `client_tools` schemas. */
  getToolSchemas(): ClientToolSchema[] {
    return this._tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: toToolParameters(tool.parameters),
      },
    }));
  }

  /** All registered tools as compact `tool_call_description` entries. */
  getToolCallDescriptions(): ToolCallDescription[] {
    return this._tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: toInputSchema(toToolParameters(tool.parameters)),
    }));
  }

  /**
   * Run a registered tool's handler with the given (already-parsed) arguments.
   * Throws if the tool isn't registered. The handler's return value is passed
   * through untouched.
   */
  async execute(
    name: string,
    args: unknown,
    groupName?: string,
  ): Promise<unknown> {
    const tool = this.getTool(name, groupName);
    if (!tool) throw new Error(`Tool "${name}" is not registered.`);
    return await tool.handler(args as Record<string, unknown>);
  }

  /** Subscribe to registry changes. Returns an unsubscribe function. */
  subscribe(listener: Listener): () => void {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /** Monotonic version, bumped on every change. Use as a change signal. */
  getVersion(): number {
    return this._version;
  }

  private emit(): void {
    this._version += 1;
    for (const listener of this._listeners) listener();
  }
}
