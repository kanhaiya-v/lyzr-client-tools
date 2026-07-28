"use client";

import { useMutation } from "@tanstack/react-query";
import {
  useBeginTurn,
  useClientToolsSchema,
  useExecuteClientToolCalls,
  useSystemPromptVariables,
} from "lyzr-client-tools";

import { useSessionStore } from "@/store/session-store";
import { sendChatMessage } from "@/features/chat/api/send-message";
import {
  getMessageContent,
  getMessageToolCalls,
  useChatStore,
} from "@/features/chat/store/chat-store";

// Safety bound on the tool-call round-trip loop.
const MAX_TOOL_ROUNDS = 6;

/**
 * React Query mutation for a full conversation turn. Sends the user's message,
 * and whenever the agent responds with client tool calls, executes them, stores
 * the returned history, and sends the tool results back — looping until the
 * agent replies with text.
 */
export function useSendMessage() {
  const addUserMessage = useChatStore((s) => s.addUserMessage);
  const addAssistantMessage = useChatStore((s) => s.addAssistantMessage);
  const appendHistory = useChatStore((s) => s.appendHistory);

  // Registry-backed getters/executor from the package (stable per provider).
  const getClientTools = useClientToolsSchema();
  const getSystemPromptVariables = useSystemPromptVariables();
  const executeClientToolCalls = useExecuteClientToolCalls();
  const beginTurn = useBeginTurn();

  return useMutation({
    mutationFn: async (message: string) => {
      const sessionId = useSessionStore.getState().sessionId;

      // Record the user turn in the local history (API `messages` schema). The
      // stream API doesn't echo history back, so we accumulate it ourselves and
      // send the full conversation as context on every request.
      appendHistory([{ role: "user", content: message }]);

      // Snapshot guarded app-state just before sending, so if the user edits it
      // while this request is in flight, executing its tool calls detects the
      // conflict. Re-captured before every request in the loop.
      let baseline = beginTurn();
      let result = await sendChatMessage({
        messages: useChatStore.getState().messageHistory,
        sessionId,
        clientTools: getClientTools(),
        systemPromptVariables: getSystemPromptVariables(),
      });

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        // Store the assistant message exactly as the API returned it (UI).
        addAssistantMessage(result.response);

        const content = getMessageContent(result.response) ?? "";
        // Trim tool_calls to the shape the API accepts:
        // { id, type, function } (drop `index`/`provider_specific_fields`).
        const toolCalls = getMessageToolCalls(result.response).map((call) => ({
          id: call.id,
          type: call.type,
          function: {
            name: call.function.name,
            arguments: call.function.arguments,
          },
        }));

        // A turn ends when there are no tool calls (plain text reply). Either
        // way, append the assistant message to the local history first.
        if (result.clientToolCalls.length === 0) {
          appendHistory([{ role: "assistant", content }]);
          break;
        }
        appendHistory([{ role: "assistant", content, tool_calls: toolCalls }]);

        // Execute the tool calls (in order) into Lyzr tool-result messages,
        // guarding against user edits that landed since this request was built.
        const toolResults = await executeClientToolCalls(result.clientToolCalls, {
          baseline,
        });

        // Append the tool results, then send the full accumulated history back.
        appendHistory(toolResults);
        baseline = beginTurn(); // fresh baseline for the next request
        result = await sendChatMessage({
          messages: useChatStore.getState().messageHistory,
          sessionId,
          clientTools: getClientTools(),
          systemPromptVariables: getSystemPromptVariables(),
        });
      }

      return result;
    },

    onMutate: (message) => {
      addUserMessage(message);
    },

    onError: (error) => {
      addAssistantMessage(
        `⚠️ ${error instanceof Error ? error.message : "Something went wrong."}`
      );
    },
  });
}
