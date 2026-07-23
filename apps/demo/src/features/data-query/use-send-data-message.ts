"use client";

import { useMutation } from "@tanstack/react-query";
import {
  useClientToolsSchema,
  useExecuteClientToolCalls,
  useSystemPromptVariables,
} from "lyzr-client-tools";

import { sendChatMessage } from "@/features/chat/api/send-message";
import {
  getMessageContent,
  getMessageToolCalls,
} from "@/features/chat/store/chat-store";
import { useDataQueryStore } from "@/features/data-query/store";

const MAX_TOOL_ROUNDS = 6;

/**
 * A self-contained conversation turn for the Data Query example. Talks to the
 * "data" agent, exposes the tools registered in *this* subtree's provider
 * (just `list_rfqs`), executes the agent's tool calls, and loops until text.
 * Uses its own store so it never mixes with the Frontend Tool Calls chat.
 */
export function useSendDataMessage() {
  const addUser = useDataQueryStore((s) => s.addUser);
  const addAssistant = useDataQueryStore((s) => s.addAssistant);
  const appendHistory = useDataQueryStore((s) => s.appendHistory);

  const getClientTools = useClientToolsSchema();
  const getSystemPromptVariables = useSystemPromptVariables();
  const executeClientToolCalls = useExecuteClientToolCalls();

  return useMutation({
    mutationFn: async (message: string) => {
      const sessionId = useDataQueryStore.getState().sessionId;

      appendHistory([{ role: "user", content: message }]);

      let result = await sendChatMessage({
        agentKey: "data",
        messages: useDataQueryStore.getState().history,
        sessionId,
        clientTools: getClientTools(),
        systemPromptVariables: getSystemPromptVariables(),
      });

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const content = getMessageContent(result.response) ?? "";
        const toolCalls = getMessageToolCalls(result.response).map((call) => ({
          id: call.id,
          type: call.type,
          function: { name: call.function.name, arguments: call.function.arguments },
        }));

        if (result.clientToolCalls.length === 0) {
          addAssistant(content);
          appendHistory([{ role: "assistant", content }]);
          break;
        }

        // Tool-call turn — show a chip and record the assistant signal message.
        addAssistant(content, toolCalls.map((t) => t.function.name).join(", "));
        appendHistory([{ role: "assistant", content, tool_calls: toolCalls }]);

        const toolResults = await executeClientToolCalls(result.clientToolCalls);
        appendHistory(toolResults);

        result = await sendChatMessage({
          agentKey: "data",
          messages: useDataQueryStore.getState().history,
          sessionId,
          clientTools: getClientTools(),
          systemPromptVariables: getSystemPromptVariables(),
        });
      }

      return result;
    },

    onMutate: (message) => addUser(message),
    onError: (error) =>
      addAssistant(`⚠️ ${error instanceof Error ? error.message : "Something went wrong."}`),
  });
}
