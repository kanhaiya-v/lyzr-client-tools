import { Hand, Info, Network, ShieldCheck } from "lucide-react";

import {
  Callout,
  Code,
  DocLinks,
  DocSection,
  Pill,
  PropsTable,
  Signature,
} from "@/components/docs/doc-kit";
import { CodeBlock } from "@/components/docs/code-block";

/**
 * The "Documentation" tab for the Frontend Tool Calls example — explains the
 * architecture, the agent-prompt contract, and how the example is wired on top
 * of lyzr-client-tools (client tools → shared state → human-in-the-loop).
 */
export function ExampleDocs() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-12 px-6 py-10 md:px-10">
        <header className="animate-fade-up">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground/70">
            Example · How it works
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            An agent that drives this UI
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            The chat in the Preview tab is a live Lyzr agent that operates this
            app through <em>client tools</em> — it opens workflows, fills the
            onboarding form, shows customer tables, and asks for your approval
            before saving. Everything below is built on{" "}
            <Code>lyzr-client-tools</Code>.
          </p>
        </header>

        <DocSection title="The round-trip" kicker="Architecture">
          <p>
            Every turn, the app sends your message together with the tools the
            agent may call (<Code>client_tools</Code>) and a live snapshot of
            the UI (<Code>system_prompt_variables</Code>). If the agent responds
            with tool calls, the app runs them locally — mutating this very UI —
            then sends the results back and loops until the agent replies with
            text.
          </p>
          <PropsTable
            rows={[
              {
                name: "1 · Send",
                type: "→ agent",
                desc: "User message + client_tools + system_prompt_variables.",
              },
              {
                name: "2 · Stream",
                type: "SSE",
                desc: "Text chunks, or a client_tool_calls event.",
              },
              {
                name: "3 · Execute",
                type: "local",
                desc: "Run each tool's handler — this updates the UI.",
              },
              {
                name: "4 · Reply",
                type: "→ agent",
                desc: "Append the assistant tool-call message + tool results.",
              },
              {
                name: "5 · Loop",
                type: "↺",
                desc: "Resend the full history until the agent answers in text.",
              },
            ]}
          />
          <Callout icon={Info} title="History is client-owned">
            The stream API doesn&apos;t echo the conversation back, so the app
            accumulates the full message history locally and sends the whole
            conversation on every request. That&apos;s what keeps the agent
            coherent across multiple tool calls.
          </Callout>
        </DocSection>

        <DocSection title="What the agent can do" kicker="Client tools">
          <p>
            Four tools are registered with{" "}
            <Code>useRegisterLyzrClientTool</Code>, each with a Zod schema for
            its arguments. The library converts them to the OpenAI-format{" "}
            <Code>client_tools</Code> the agent receives.
          </p>
          <PropsTable
            rows={[
              {
                name: "set_active_workflow",
                type: "workflow, status?",
                desc: "Open a workflow (onboarding / customer info) in the workspace.",
              },
              {
                name: "update_onboarding_form",
                type: "fields…, currentStep?",
                desc: "Fill onboarding fields and/or move the wizard between steps.",
              },
              {
                name: "submit_onboarding",
                type: "—",
                desc: "Finalize onboarding — gated by a human confirmation (below).",
              },
              {
                name: "set_customer_information",
                type: "title?, subtitle?, data[]",
                desc: "Render customer records as a table in the workspace.",
              },
            ]}
          />
        </DocSection>

        <DocSection title="What the agent can see" kicker="Shared state">
          <p>
            An always-mounted registrar declares slices of app state with{" "}
            <Code>useRegisterAppState</Code>. Each getter reads live from its
            store and can return <Code>undefined</Code> to opt out when its
            workflow isn&apos;t active. The library assembles these into{" "}
            <Code>app_state</Code> and, via each slice&apos;s{" "}
            <Code>agents</Code>, into <Code>subagent_states_scope</Code>.
          </p>
          <CodeBlock
            filename="app-state-registrar.tsx"
            code={`useRegisterAppState("workflow", () => getWorkspaceSnapshot());

useRegisterAppState(
  "onboarding",
  () => (isOnboarding() ? getOnboardingSnapshot() : undefined),
  { agents: ["customer_onboarding_agent"] },
);`}
          />
          <p>
            So the agent always knows which workflow is open and what&apos;s in
            the form — without you hand-threading that into a prompt.
          </p>
        </DocSection>

        <DocSection title="The prompt the client sends" kicker="Agent prompts">
          <p>
            The app doesn&apos;t own the agent&apos;s system prompt — that
            orchestration (routing to the onboarding vs. information subagent,
            tone, guardrails) is configured server-side in Lyzr Studio. What the{" "}
            <em>client</em> contributes on every request is context, assembled
            by <Code>useSystemPromptVariables</Code>:
          </p>
          <CodeBlock
            filename="system_prompt_variables"
            lang="json"
            code={`{
  "app_state": {
    "workflow": { "activeWorkflow": "customer_onboarding", "status": "in_progress" },
    "onboarding": { "values": { "profile": { "fullName": "Eva Paris" } }, "currentStep": "profile" }
  },
  "subagent_states_scope": {
    "customer_onboarding_agent": ["onboarding"]
  },
  "tool_call_description": [
    { "name": "update_onboarding_form", "description": "…", "input_schema": { "fullName": "string" } }
  ]
}`}
          />
          <p>
            Three parts, every turn: <Code>app_state</Code> (live UI state),{" "}
            <Code>subagent_states_scope</Code> (which subagent may read which
            slice), and <Code>tool_call_description</Code> (a compact catalog of
            the callable tools). Together with the <Code>client_tools</Code>{" "}
            schemas, that&apos;s everything the agent needs to act on the UI.
          </p>
          <Callout icon={ShieldCheck} title="No secrets in the client bundle">
            The agent id, user id, and API key are read from environment
            variables at request time — they never appear in source or in the
            payloads shown here.
          </Callout>
        </DocSection>

        <DocSection
          title="Orchestrator + specialists"
          kicker="Agent design"
        >
          <p>
            On the Studio side this is a <strong>manager + specialists</strong>{" "}
            setup. A single orchestrator owns the conversation and every tool
            call; workflow specialists only reason. It keeps one workflow active
            at a time and asks before switching, so in-progress work is never
            lost.
          </p>
          <PropsTable
            rows={[
              {
                name: "Orchestrator",
                type: "manager",
                desc: "The only agent that talks to you, executes tools, and holds the full app_state. Detects the workflow, routes to a specialist, runs the tools it requests, and relays messages.",
              },
              {
                name: "Onboarding Specialist",
                type: "sub-agent",
                desc: "Extracts & normalizes onboarding fields and decides the next tool call or question. Never talks to the user or executes tools.",
              },
              {
                name: "Information Specialist",
                type: "sub-agent",
                desc: "Handles lookup / search / summarize over a scoped slice of state. Same constraints — reasoning only.",
              },
            ]}
          />
          <p>
            Specialists never see the real tool schemas or the full state. The
            orchestrator hands each one only a scoped slice plus the compact{" "}
            <Code>tool_call_description</Code> and asks what to do next — a
            strict JSON contract:
          </p>
          <CodeBlock
            filename="sub-agent response"
            lang="json"
            code={`{
  "status": "action_required" | "user_message",
  "message": "why a tool is needed, or the text to show the user",
  "tool_name": "update_onboarding_form",
  "parameters": { "fullName": "Eva Paris" }
}`}
          />
          <p>
            <Pill>action_required</Pill> → the orchestrator executes{" "}
            <Code>tool_name</Code> — <strong>a client tool that runs right here
            in the browser</strong> — captures the result, and re-invokes the
            specialist with it, looping until the specialist returns{" "}
            <Pill>user_message</Pill>, which is relayed to you. That inner loop
            is exactly the round-trip the Preview tab performs.
          </p>
          <Callout icon={Network} title="Where lyzr-client-tools fits">
            The three prompt variables map straight onto this design:{" "}
            <Code>app_state</Code> is the orchestrator&apos;s only source of
            truth (it&apos;s told never to infer state),{" "}
            <Code>subagent_states_scope</Code> tells it how to scope state per
            specialist, and <Code>tool_call_description</Code> is the menu the
            specialists pick from. The <Code>client_tools</Code> schemas are
            what the orchestrator actually executes — and this package is the
            browser half: it exposes those tools, runs them, and feeds fresh{" "}
            <Code>app_state</Code> back on every turn.
          </Callout>
        </DocSection>

        <DocSection title="Pausing for a human" kicker="Human-in-the-loop">
          <p>
            <Code>submit_onboarding</Code> writes to a database, so it asks
            first. Its handler doesn&apos;t save directly — it{" "}
            <Code>await</Code>s an interaction, which suspends the round-trip
            until you answer:
          </p>
          <CodeBlock
            filename="onboarding-form.tsx"
            code={`const { start: confirmSubmit } = useToolInteraction("submit_onboarding");

useRegisterLyzrClientTool({
  name: "submit_onboarding",
  handler: async () => {
    try {
      await confirmSubmit({ summary: "Submit and save these details?" });
    } catch {
      return "User declined to submit; nothing was saved.";
    }
    return submitOnboarding(); // only runs after approval
  },
});`}
          />
          <p>
            A responder mounted with{" "}
            <Code>useRegisterToolInteraction(&quot;submit_onboarding&quot;)</Code>{" "}
            renders the confirmation modal. <Pill>Approve</Pill> resolves the
            promise and the handler persists; <Pill>Cancel</Pill> rejects it and
            the agent is told the user declined — then it continues gracefully.
          </p>
          <Callout icon={Hand} title="Try it">
            In the Preview tab, ask the agent to onboard a customer, let it fill
            the form, then ask it to submit. The confirmation modal will pause
            the agent until you approve or cancel.
          </Callout>
        </DocSection>

        <DocSection title="Powered by lyzr-client-tools" kicker="Mapping">
          <p>Each capability above maps to a hook from the package:</p>
          <PropsTable
            rows={[
              {
                name: "Setup",
                type: "LyzrClientToolsProvider",
                desc: "One provider owns the registries for a subtree.",
              },
              {
                name: "Register tools",
                type: "useRegisterLyzrClientTool",
                desc: "Declare a tool (Zod params + handler) for a component's lifetime.",
              },
              {
                name: "Tool payloads",
                type: "useClientToolsSchema / …Description",
                desc: "Produce client_tools and tool_call_description.",
              },
              {
                name: "Execute",
                type: "useExecuteClientToolCalls",
                desc: "Run the agent's tool calls into tool-result messages.",
              },
              {
                name: "Shared state",
                type: "useRegisterAppState / useSystemPromptVariables",
                desc: "Register slices and assemble system_prompt_variables.",
              },
              {
                name: "Human-in-the-loop",
                type: "useToolInteraction / useRegisterToolInteraction",
                desc: "Pause a handler on a promise; resolve it from your UI.",
              },
            ]}
          />
        </DocSection>

        <DocSection title="The mandatory pieces" kicker="Checklist">
          <p>To reproduce this pattern in your own app you need, at minimum:</p>
          <ul className="ml-4 list-disc space-y-1.5 text-[14px] marker:text-muted-foreground">
            <li>
              Wrap the tree in <Code>&lt;LyzrClientToolsProvider&gt;</Code>.
            </li>
            <li>
              Register at least one tool with a Standard Schema for typed,
              validated parameters.
            </li>
            <li>
              Send <Code>client_tools</Code> on every request, execute the
              returned tool calls, and send the results back.
            </li>
            <li>
              Accumulate the message history yourself — the stream API
              won&apos;t return it.
            </li>
            <li>
              For any gated tool, mount a responder for the same interaction key
              its handler <Code>await</Code>s.
            </li>
          </ul>
        </DocSection>

        <DocSection title="Read the full docs">
          <Signature>import {"{ … }"} from &quot;lyzr-client-tools&quot;;</Signature>
          <DocLinks
            links={[
              {
                title: "Registering Tools",
                desc: "useRegisterLyzrClientTool in depth",
                href: "/docs/registering-tools",
              },
              {
                title: "Shared State",
                desc: "app_state & subagent scope",
                href: "/docs/shared-state",
              },
              {
                title: "Human-in-the-Loop",
                desc: "Interaction hooks",
                href: "/docs/human-in-the-loop",
              },
              {
                title: "Executing Calls",
                desc: "The tool-call executor",
                href: "/docs/executing-tool-calls",
              },
            ]}
          />
        </DocSection>
      </div>
    </div>
  );
}
