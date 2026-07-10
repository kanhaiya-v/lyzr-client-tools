import { Info } from "lucide-react";

import {
  Callout,
  Code,
  DocLinks,
  DocPage,
  DocSection,
  PropsTable,
  Signature,
} from "@/components/docs/doc-kit";
import { CodeBlock } from "@/components/docs/code-block";

export default function SharedStateDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Shared State"
      lede="Give the agent live context about your UI. Components register named slices of app state; the library assembles them into the app_state and subagent_states_scope that Lyzr expects — read fresh every request, so the agent always sees what's on screen right now."
    >
      <DocSection title="How it works" kicker="Concept">
        <p>
          Anywhere in your UI, a component declares a <em>slice</em> — a key and
          a live getter. When you build a request, the library walks every
          registered slice, calls its getter, and assembles{" "}
          <Code>app_state</Code>. A slice can also list which subagents may read
          it, which becomes <Code>subagent_states_scope</Code>. Getters that
          return <Code>undefined</Code> are omitted, so a slice can opt out when
          its part of the UI isn&apos;t relevant.
        </p>
        <Callout icon={Info} title="Store-agnostic">
          Slices read from whatever store you use (Zustand, Redux, context, a
          ref). The library never holds your state — it only holds the getters
          and calls them on demand.
        </Callout>
      </DocSection>

      <DocSection title="useRegisterAppState" kicker="Hook">
        <Signature>
          {"useRegisterAppState(key, getSnapshot, options?): void"}
        </Signature>
        <p>
          Register a slice for the lifetime of the calling component. The getter
          is read fresh at request-build time — so it should read live state and
          may return <Code>undefined</Code> to omit the key. Registration itself
          is static; you never re-register when the underlying data changes.
        </p>
        <PropsTable
          rows={[
            {
              name: "key",
              type: "string",
              required: true,
              desc: (
                <>
                  Key this slice appears under in <Code>app_state</Code>.
                  Duplicate keys throw.
                </>
              ),
            },
            {
              name: "getSnapshot",
              type: "() => unknown",
              required: true,
              desc: "Live reader; return undefined to omit the key.",
            },
            {
              name: "options.agents",
              type: "string[]",
              desc: (
                <>
                  Subagents allowed to read this key (feeds{" "}
                  <Code>subagent_states_scope</Code>). Omit for global state.
                </>
              ),
            },
          ]}
        />
        <p>
          The demo declares all of its slices in one always-mounted registrar:
        </p>
        <CodeBlock
          filename="app-state-registrar.tsx"
          code={`"use client";

import { useRegisterAppState } from "lyzr-client-tools";

export function AppStateRegistrar() {
  // Global workflow state — always shared, not scoped to a subagent.
  useRegisterAppState("workflow", () => getWorkspaceSnapshot());

  // Onboarding data — only while that workflow is active.
  useRegisterAppState(
    "onboarding",
    () =>
      getWorkspaceSnapshot().activeWorkflow === "customer_onboarding"
        ? getOnboardingSnapshot()
        : undefined,
    { agents: ["customer_onboarding_agent"] },
  );

  return null; // renders nothing — it just declares slices
}`}
        />
      </DocSection>

      <DocSection title="useAppState" kicker="Hook">
        <Signature>{"useAppState(): () => Record<string, unknown>"}</Signature>
        <p>
          A stable getter for the current <Code>app_state</Code> — each
          registered slice&apos;s live snapshot, keyed by its key (slices
          returning <Code>undefined</Code> are dropped). Imperative on purpose:
          call it when you build the request.
        </p>
        <CodeBlock
          filename="usage.tsx"
          code={`const getAppState = useAppState();

await sendToAgent({
  message,
  system_prompt_variables: { app_state: getAppState() },
});`}
        />
      </DocSection>

      <DocSection title="useSubagentStatesScope" kicker="Hook">
        <Signature>
          {"useSubagentStatesScope(): () => Record<string, string[]>"}
        </Signature>
        <p>
          A stable getter for <Code>subagent_states_scope</Code> — the{" "}
          <Code>{"{ agent: [keys…] }"}</Code> map inverted from each slice&apos;s{" "}
          <Code>agents</Code>. Slices without <Code>agents</Code> stay global
          and don&apos;t appear here.
        </p>
        <CodeBlock
          filename="subagent_states_scope"
          lang="json"
          code={`{
  "customer_onboarding_agent": ["onboarding"],
  "customer_information_retreival_agent": ["customer_information"]
}`}
        />
      </DocSection>

      <DocSection title="useSystemPromptVariables" kicker="Hook">
        <Signature>
          {"useSystemPromptVariables(): () => SystemPromptVariables"}
        </Signature>
        <p>
          The convenience hook: one getter that assembles the whole{" "}
          <Code>system_prompt_variables</Code> payload —{" "}
          <Code>app_state</Code>, <Code>subagent_states_scope</Code>, and{" "}
          <Code>tool_call_description</Code> — in a single call. It&apos;s
          composed from the individual getters, so reach for those if you only
          need a piece.
        </p>
        <CodeBlock
          filename="use-send-message.ts"
          code={`const getSystemPromptVariables = useSystemPromptVariables();

await sendChatMessage({
  message,
  systemPromptVariables: getSystemPromptVariables(),
  // → { app_state, subagent_states_scope, tool_call_description }
});`}
        />
      </DocSection>

      <DocSection title="AppStateRegistry" kicker="Class">
        <p>
          The framework-agnostic core behind the hooks (one per provider,
          reachable via <Code>useLyzrClientTools().appState</Code>). You rarely
          touch it directly, but it&apos;s here when you need it.
        </p>
        <PropsTable
          rows={[
            {
              name: "register(slice)",
              type: "() => void",
              desc: "Add a slice { key, getSnapshot, agents? }. Returns its unregister fn. Throws on duplicate key.",
            },
            {
              name: "unregister(key)",
              type: "void",
              desc: "Remove a slice by key.",
            },
            {
              name: "getAppState()",
              type: "Record<string, unknown>",
              desc: "Assemble app_state from live snapshots (undefined omitted).",
            },
            {
              name: "getSubagentStatesScope()",
              type: "Record<string, string[]>",
              desc: "Invert slices' agents into { agent: [keys…] }.",
            },
            {
              name: "slices",
              type: "readonly AppStateSlice[]",
              desc: "All registered slices.",
            },
            {
              name: "subscribe(fn)",
              type: "() => void",
              desc: "Observe changes; returns an unsubscribe fn.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Tool Payloads",
              desc: "client_tools & tool_call_description",
              href: "/docs/tool-payloads",
            },
            {
              title: "Executing Calls",
              desc: "Run the tool calls the agent returns",
              href: "/docs/executing-tool-calls",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
