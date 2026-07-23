import type { ClientToolSchema } from "lyzr-client-tools";
import type {
  ChatHistoryMessage,
  ChatResponse,
  ChatToolCall,
} from "@/features/chat/store/chat-store";

// Same-origin proxy route. The API key + user/agent ids live server-side in
// this route, so they never reach the browser (see src/app/api/chat/route.ts).
const CHAT_API_URL = "/api/chat";

export type SendMessageParams = {
  /** A new user message. Omit when sending `messages` (tool-result turn). */
  message?: string;
  /** Full message history (used to send tool results back). Replaces `message`. */
  messages?: ChatHistoryMessage[];
  /** Session id for this conversation (defaults to the server value). */
  sessionId?: string;
  /** Registered client-tool schemas to expose to the agent. */
  clientTools?: ClientToolSchema[];
  /** Values injected into the agent's system prompt (e.g. app_state). */
  systemPromptVariables?: Record<string, unknown>;
  /** Which server-side agent to target (proxy resolves it). Defaults to "default". */
  agentKey?: string;
};

/**
 * The stream API emits Server-Sent Events (`data: ...` lines, terminated by
 * `data: [DONE]`) in two shapes:
 *  - text reply: each event is a raw text fragment; concatenate them.
 *  - tool-call reply: a single JSON event
 *    `{ "type": "client_tool_calls", "tool_calls": [...] }` (no history).
 */
type StreamToolCallEvent = {
  type: "client_tool_calls";
  tool_calls: ChatToolCall[];
};

export type ChatResult = {
  /** The API `response` field, stored verbatim as the assistant message. */
  response: ChatResponse;
  /** Client tools the agent wants executed (empty for a plain text reply). */
  clientToolCalls: ChatToolCall[];
  /** Full conversation history (present on a tool-call turn, else empty). */
  messages: ChatHistoryMessage[];
};

/** Parse one SSE `data:` payload: `null` = ignore, string = text, object = tool-call event. */
function parseStreamEvent(payload: string): StreamToolCallEvent | string | null {
  if (payload === "[DONE]") return null;

  // Tool-call events are JSON objects; text fragments are raw strings. Only
  // attempt a parse when it looks like an object, and only treat it as a
  // tool-call event when the discriminant matches — otherwise it's just text.
  if (payload.startsWith("{")) {
    try {
      const parsed = JSON.parse(payload) as { type?: unknown };
      if (parsed && parsed.type === "client_tool_calls") {
        return parsed as StreamToolCallEvent;
      }
    } catch {
      // Not valid JSON (e.g. a partial fragment) — fall through to text.
    }
  }
  return payload;
}

/**
 * Send a message through the same-origin `/api/chat` proxy (which forwards to
 * the Lyzr stream API with the server-held key). Consumes the SSE stream and
 * returns the assembled `response` (text string, or a tool-call object) plus
 * any client tool calls.
 */
export async function sendChatMessage({
  message,
  messages,
  sessionId,
  clientTools = [],
  systemPromptVariables = {},
  agentKey,
}: SendMessageParams): Promise<ChatResult> {
  const body: Record<string, unknown> = {
    sessionId,
    clientTools,
    systemPromptVariables,
    agentKey,
  };
  // A tool-result turn sends `messages` (history + tool result) and no `message`.
  if (messages) {
    body.messages = messages;
  } else {
    body.message = message ?? "";
  }

  const response = await fetch(CHAT_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Chat request failed (${response.status})${detail ? `: ${detail}` : ""}`
    );
  }

  // Read the SSE stream: accumulate text fragments, and capture the tool-call
  // event if one arrives. Events are `data:`-prefixed and delimited by a blank
  // line (`\n\n`); the reader hands us arbitrary byte chunks, so we buffer until
  // a full event is available. Splitting on the event delimiter (not every
  // newline) preserves newlines that are part of the text content (e.g. markdown).
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let textContent = "";
  let toolCalls: ChatToolCall[] = [];

  const consumeEvent = (rawEvent: string) => {
    const event = rawEvent.replace(/\r/g, ""); // tolerate CRLF framing
    if (!event.startsWith("data:")) return;
    let payload = event.slice("data:".length);
    if (payload.startsWith(" ")) payload = payload.slice(1); // strip one SSE space
    const parsed = parseStreamEvent(payload);
    if (parsed === null) return; // [DONE]
    if (typeof parsed === "string") textContent += parsed;
    else toolCalls = parsed.tool_calls;
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sepIndex: number;
    while ((sepIndex = buffer.indexOf("\n\n")) !== -1) {
      consumeEvent(buffer.slice(0, sepIndex));
      buffer = buffer.slice(sepIndex + 2);
    }
  }
  if (buffer.trim()) consumeEvent(buffer); // trailing event without a delimiter

  if (toolCalls.length > 0) {
    return {
      response: { content: textContent, role: "assistant", tool_calls: toolCalls },
      clientToolCalls: toolCalls,
      messages: [],
    };
  }

  return { response: textContent, clientToolCalls: [], messages: [] };
}
