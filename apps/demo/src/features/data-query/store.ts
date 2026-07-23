import { create } from "zustand";

import type { Rfq } from "@/features/data-query/data/rfqs";

/** A message shown in the Data Query chat transcript. */
export type DqMessage = {
  id: string;
  role: "user" | "assistant";
  /** Text to render (empty for a pure tool-call turn). */
  content: string;
  /** Set when this assistant turn was a tool call, for the "queried" chip. */
  tool?: string;
};

/** Raw message in the API `messages` schema (accumulated locally). */
export type DqHistoryMessage = Record<string, unknown>;

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
}

const WELCOME: DqMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Ask me to list or filter RFQs — e.g. *\"show open RFQs from IT Outlet\"* or *\"which requests include LED TVs?\"*",
};

type DataQueryStore = {
  messages: DqMessage[];
  history: DqHistoryMessage[];
  sessionId: string;
  /** Latest tool results, rendered as a table. */
  results: { title: string; rows: Rfq[] } | null;

  addUser: (content: string) => void;
  addAssistant: (content: string, tool?: string) => void;
  appendHistory: (messages: DqHistoryMessage[]) => void;
  setResults: (title: string, rows: Rfq[]) => void;
  reset: () => void;
};

export const useDataQueryStore = create<DataQueryStore>((set) => ({
  messages: [WELCOME],
  history: [],
  sessionId: `dq-${newId()}`,
  results: null,

  addUser: (content) =>
    set((s) => ({ messages: [...s.messages, { id: newId(), role: "user", content }] })),

  addAssistant: (content, tool) =>
    set((s) => ({
      messages: [...s.messages, { id: newId(), role: "assistant", content, tool }],
    })),

  appendHistory: (messages) => set((s) => ({ history: [...s.history, ...messages] })),

  setResults: (title, rows) => set({ results: { title, rows } }),

  reset: () =>
    set({ messages: [WELCOME], history: [], results: null, sessionId: `dq-${newId()}` }),
}));
