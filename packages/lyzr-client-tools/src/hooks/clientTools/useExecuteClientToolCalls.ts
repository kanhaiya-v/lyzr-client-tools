'use client';

import { useCallback } from 'react';

import { useLyzrClientTools } from '../../components/LyzrClientToolsProvider';
import type { AppStateRegistry } from '../../utils/AppStateRegistry';
import type { ConflictController } from '../../utils/ConflictController';
import type { StateBaseline } from '../../utils/StateBaseline';
import type {
  LyzrClientTool,
  LyzrToolCall,
  LyzrToolResult,
  ToolRegistry,
} from '../../utils/ToolRegistry';

/**
 * The `name` on a tool-result message. Lyzr pairs a result to its call by
 * `tool_call_id`, not by name; a fixed marker identifies it as a client tool.
 */
const TOOL_RESULT_NAME = 'local_tool';

/** Coerce a handler's return value into tool-message `content` (a string). */
function toContent(output: unknown): string {
  if (typeof output === 'string') return output;
  if (output === undefined || output === null) {
    return 'Tool executed successfully.';
  }
  try {
    return JSON.stringify(output);
  } catch {
    return String(output);
  }
}

/** Options for a batch of tool-call execution. */
export type ExecuteToolCallsOptions = {
  /**
   * The turn baseline from `useBeginTurn()`, captured when this request was
   * built. Enables conflict detection: a guarded tool whose state changed since
   * the baseline pauses for resolution before its handler runs. Omit to disable
   * guarding (unchanged behavior).
   */
  baseline?: StateBaseline;
};

/** Which guarded keys of `tool` changed vs. the baseline. */
function changedGuards(
  tool: LyzrClientTool,
  baseline: StateBaseline,
  appState: AppStateRegistry,
): string[] {
  // `changedSince` compares as the agent sees the state (JSON-normalized), so
  // agent-invisible differences (e.g. a key cleared to `undefined`) don't count.
  return (tool.guards ?? []).filter((key) =>
    appState.changedSince(baseline, key),
  );
}

/** Build a `{ key: value }` record from keys and a value getter. */
function pick(
  keys: string[],
  get: (key: string) => unknown,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys) out[key] = get(key);
  return out;
}

/**
 * The tool-result content sent back when the user kept their version. Carries
 * the fresh values so the agent can re-reason instead of retrying blind.
 */
function staleNotice(
  toolName: string,
  changedKeys: string[],
  appState: AppStateRegistry,
): Record<string, unknown> {
  const keyList = changedKeys.map((k) => `\`${k}\``).join(', ');
  return {
    status: 'aborted_state_changed',
    changed: changedKeys,
    message:
      `The user changed ${keyList} after "${toolName}" was requested, so the ` +
      `change was not applied. Re-evaluate using the current values below.`,
    current: pick(changedKeys, (k) => appState.getSliceSnapshot(k)),
  };
}

type ExecuteContext = {
  registry: ToolRegistry;
  appState: AppStateRegistry;
  conflicts: ConflictController;
  baseline?: StateBaseline;
};

/** Execute a single tool call into its Lyzr tool-result message. */
async function executeOne(
  call: LyzrToolCall,
  ctx: ExecuteContext,
): Promise<LyzrToolResult> {
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(call.function.arguments || '{}');
  } catch {
    // Malformed arguments — run the handler with an empty object.
  }

  const name = call.function.name;
  let content: string;
  try {
    const tool = ctx.registry.getTool(name);

    // Conflict guard: if this tool declares `guards` and a baseline was given,
    // check whether any guarded slice changed since the request was built.
    if (tool?.guards?.length && ctx.baseline) {
      const changed = changedGuards(tool, ctx.baseline, ctx.appState);
      if (changed.length > 0) {
        const applyAgent = await ctx.conflicts.request({
          toolName: tool.name,
          changedKeys: changed,
          base: pick(changed, (k) => ctx.baseline!.get(k)),
          current: pick(changed, (k) => ctx.appState.getSliceSnapshot(k)),
          proposedArgs: args,
        });
        if (!applyAgent) {
          // Keep the user's version: skip the handler, tell the agent.
          return {
            role: 'tool',
            tool_call_id: call.id,
            name: TOOL_RESULT_NAME,
            content: toContent(staleNotice(tool.name, changed, ctx.appState)),
          };
        }
        // Apply the agent's change: fall through and run the handler.
      }
    }

    content = toContent(await ctx.registry.execute(name, args));
  } catch (error) {
    // Surface the failure to the agent rather than aborting the batch.
    content = error instanceof Error ? error.message : 'Tool execution failed.';
  }

  return {
    role: 'tool',
    tool_call_id: call.id,
    name: TOOL_RESULT_NAME,
    content,
  };
}

/**
 * Returns a stable executor for a batch of client tool calls.
 *
 * Give it the `tool_calls` array from a Lyzr chat/stream response; it runs each
 * tool via the registry and resolves to an array of tool-result messages (Lyzr
 * `messages` schema) in the **same order** as the input — ready to append to
 * the conversation and send back. Calls run concurrently; a failing tool
 * yields an error-message result instead of rejecting the whole batch.
 *
 * Pass `{ baseline }` (from `useBeginTurn()`) to enable app-state conflict
 * resolution: a guarded tool whose state the user changed mid-request pauses for
 * the user to keep their version or apply the agent's change (see
 * `useRegisterStateConflict`). Conflicting prompts are shown one at a time;
 * non-conflicting calls still run in parallel.
 *
 *   const executeClientToolCalls = useExecuteClientToolCalls();
 *   const results = await executeClientToolCalls(response.tool_calls, { baseline });
 */
export function useExecuteClientToolCalls(): (
  toolCalls: LyzrToolCall[],
  options?: ExecuteToolCallsOptions,
) => Promise<LyzrToolResult[]> {
  const { registry, appState, conflicts } = useLyzrClientTools();

  return useCallback(
    (toolCalls, options) =>
      Promise.all(
        toolCalls.map((call) =>
          executeOne(call, {
            registry,
            appState,
            conflicts,
            baseline: options?.baseline,
          }),
        ),
      ),
    [registry, appState, conflicts],
  );
}
