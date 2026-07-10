'use client';

import { useCallback } from 'react';

import { useToolRegistry } from './useToolRegistry';
import type { LyzrToolCall, LyzrToolResult } from '../../utils/ToolRegistry';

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

/** Execute a single tool call into its Lyzr tool-result message. */
async function executeOne(
  call: LyzrToolCall,
  execute: (name: string, args: unknown) => Promise<unknown>,
): Promise<LyzrToolResult> {
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(call.function.arguments || '{}');
  } catch {
    // Malformed arguments — run the handler with an empty object.
  }

  let content: string;
  try {
    content = toContent(await execute(call.function.name, args));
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
 *   const executeClientToolCalls = useExecuteClientToolCalls();
 *   const results = await executeClientToolCalls(response.tool_calls);
 */
export function useExecuteClientToolCalls(): (
  toolCalls: LyzrToolCall[],
) => Promise<LyzrToolResult[]> {
  const registry = useToolRegistry();

  return useCallback(
    (toolCalls) =>
      Promise.all(
        toolCalls.map((call) =>
          executeOne(call, (name, args) => registry.execute(name, args)),
        ),
      ),
    [registry],
  );
}
