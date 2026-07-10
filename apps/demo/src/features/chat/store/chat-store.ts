import { create } from "zustand";

export type ChatRole = "user" | "assistant";

/** A tool call as returned by the chat API. */
export type ChatToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

/**
 * The raw `response` field from the chat API:
 *  - a plain string (text-only reply), or
 *  - an object with `content` (may be null) and `tool_calls` (tool-call reply).
 */
export type ChatResponse =
  | string
  | {
      content: string | null;
      role?: string;
      tool_calls?: ChatToolCall[];
      [key: string]: unknown;
    };

export type ChatMessage = {
  id: string;
  role: ChatRole;
  /** User text, or the assistant `response` exactly as returned by the API. */
  response: ChatResponse;
};

/** A raw message object from the API's `messages` history array. */
export type ChatHistoryMessage = Record<string, unknown>;

/** Display text for a message, or null when there's nothing to show (tool-only). */
export function getMessageContent(response: ChatResponse): string | null {
  if (typeof response === "string") return response;
  return response.content ?? null;
}

/** Tool calls carried by an assistant response (empty for plain text). */
export function getMessageToolCalls(response: ChatResponse): ChatToolCall[] {
  if (typeof response === "string") return [];
  return response.tool_calls ?? [];
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  response: "Hi! I'm your assistant. How can I help you today?",
};

/**
 * Holds the chat transcript. Assistant messages store the API `response`
 * exactly as returned (string or tool-call object); network/loading state is
 * owned by the React Query mutation (see useSendMessage).
 */
type ChatStore = {
  messages: ChatMessage[];
  /**
   * Full conversation history in the API `messages` schema (user / assistant /
   * tool entries), accumulated locally across the whole session. This is the
   * context sent on every request — the stream API does not echo history back.
   */
  messageHistory: ChatHistoryMessage[];
  addUserMessage: (content: string) => void;
  /** Store an assistant message exactly as the API `response` returned it. */
  addAssistantMessage: (response: ChatResponse) => void;
  /** Append one or more messages (API schema format) to the local history. */
  appendHistory: (messages: ChatHistoryMessage[]) => void;
  reset: () => void;
};

export const useChatStore = create<ChatStore>((set) => ({
  messages: [WELCOME_MESSAGE],
  messageHistory: [],

  addUserMessage: (content) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { id: createId(), role: "user", response: content },
      ],
    })),

  addAssistantMessage: (response) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { id: createId(), role: "assistant", response },
      ],
    })),

  appendHistory: (messages) =>
    set((state) => ({
      messageHistory: [...state.messageHistory, ...messages],
    })),

  reset: () => set({ messages: [WELCOME_MESSAGE], messageHistory: [] }),
}));

if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
  // Dev affordance: inspect/drive the chat store from the console.
  (window as unknown as { chat: typeof useChatStore }).chat = useChatStore;
}
