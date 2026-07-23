import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ExampleTabs } from "@/features/frontend-tools/components/example-tabs";
import type { CodeFile } from "@/features/frontend-tools/components/code-explorer";

// Files worth reading from a consumer's perspective — setup, a tool, shared
// state, the HITL responder, and the (transport-agnostic) round-trip. None
// contain secrets; keys/ids are read from env at runtime, not written here.
const SOURCES: Omit<CodeFile, "code">[] = [
  {
    label: "App Providers",
    path: "src/providers.tsx",
    description:
      "Wraps the app in LyzrClientToolsProvider and mounts the always-on tool + app-state registrars.",
    lang: "tsx",
  },
  {
    label: "Client Tool",
    path: "src/features/frontend-tools/components/workspace-tools.tsx",
    description:
      "A client tool: Zod-typed parameters plus a handler that mutates the UI.",
    lang: "tsx",
  },
  {
    label: "Shared State",
    path: "src/features/frontend-tools/components/app-state-registrar.tsx",
    description:
      "Registers the app_state slices the agent receives on every turn.",
    lang: "tsx",
  },
  {
    label: "HITL Responder",
    path: "src/features/frontend-tools/components/submit-onboarding-confirm.tsx",
    description:
      "The confirmation modal that pauses submit_onboarding until the user approves.",
    lang: "tsx",
  },
  {
    label: "Round-trip Loop",
    path: "src/features/chat/api/use-send-message.ts",
    description:
      "Sends the turn with tools + shared state, executes tool calls, and loops until text.",
    lang: "ts",
  },
  {
    label: "Stream Transport",
    path: "src/features/chat/api/send-message.ts",
    description:
      "Calls the Lyzr stream API and parses the SSE response into text or tool calls.",
    lang: "ts",
  },
  {
    label: "Agent · Orchestrator",
    path: "src/features/frontend-tools/agents/orchestrator.md",
    description:
      "The manager agent's exact system prompt — owns the conversation, state, tool execution, and routing.",
    lang: "md",
  },
  {
    label: "Agent · Onboarding",
    path: "src/features/frontend-tools/agents/onboarding-specialist.md",
    description:
      "The onboarding specialist sub-agent's exact system prompt (reasoning only, returns JSON).",
    lang: "md",
  },
  {
    label: "Agent · Information",
    path: "src/features/frontend-tools/agents/information-specialist.md",
    description:
      "The information-retrieval specialist sub-agent's exact system prompt (reasoning only, returns JSON).",
    lang: "md",
  },
];

function readSource(relPath: string): string {
  for (const base of [process.cwd(), join(process.cwd(), "apps/demo")]) {
    try {
      return readFileSync(join(base, relPath), "utf8");
    } catch {
      // Try the next candidate base.
    }
  }
  return `// Unable to load ${relPath}`;
}

export default function FrontendToolCallsExample() {
  const codeFiles: CodeFile[] = SOURCES.map((s) => ({
    ...s,
    code: readSource(s.path),
  }));

  return <ExampleTabs codeFiles={codeFiles} />;
}
