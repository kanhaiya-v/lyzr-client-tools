import { Info, ShieldCheck } from "lucide-react";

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

export default function StateConflictsDoc() {
  return (
    <DocPage
      eyebrow="Shared State"
      title="App-state conflicts"
      lede="A request carries a snapshot of your state to the agent. If the user edits that state while the request is in flight, the agent's tool call — reasoned from the old snapshot — would silently overwrite the edit. Guarding turns that race into a human-in-the-loop decision: keep the user's version, or apply the agent's change."
    >
      <DocSection title="The race" kicker="Why">
        <p>
          The window is between <strong>t₀</strong> (the request is built and{" "}
          <Code>app_state</Code> is read) and <strong>t₂</strong> (the agent's
          tool call executes). A user edit at <strong>t₁</strong> lands in
          between — so the handler, running args the agent reasoned from the
          stale snapshot, clobbers it. This is a classic lost update.
        </p>
        <Callout icon={Info} title="Only app-state keys are guardable">
          You guard the same keys you register with{" "}
          <Code>useRegisterAppState</Code>. State the agent never saw can&apos;t
          have an agent-side conflict, so there&apos;s nothing to guard.
        </Callout>
      </DocSection>

      <DocSection title="1 · Declare what a tool guards" kicker="guards">
        <Signature>{"guards?: string[]"}</Signature>
        <p>
          Add <Code>guards</Code> to any state-mutating tool. The keys match your{" "}
          <Code>useRegisterAppState</Code> keys.
        </p>
        <CodeBlock
          filename="onboarding-tools.tsx"
          code={`useRegisterLyzrClientTool({
  name: "update_onboarding_form",
  type: "function",
  description: "Update fields of the onboarding form.",
  guards: ["onboarding"], // ← same key as useRegisterAppState("onboarding", …)
  parameters: z.object({ fullName: z.string().optional() /* … */ }),
  handler: (args) => applyOnboarding(args),
});`}
        />
      </DocSection>

      <DocSection title="2 · Baseline at send, guard at execute" kicker="useBeginTurn">
        <p>
          <Code>useBeginTurn()</Code> snapshots every guarded key right before
          you send. Pass the result to <Code>executeClientToolCalls</Code>; it
          compares each guarded handler&apos;s keys against the baseline before
          running.
        </p>
        <CodeBlock
          filename="use-send-message.ts"
          code={`const beginTurn = useBeginTurn();
const executeClientToolCalls = useExecuteClientToolCalls();

const baseline = beginTurn();            // snapshot guarded state now
const res = await sendToAgent({ /* … */ });

if (res.tool_calls?.length) {
  // a guarded tool whose state changed since \`baseline\` pauses for resolution
  const results = await executeClientToolCalls(res.tool_calls, { baseline });
  await sendToAgent({ messages: [...history, ...results] });
}`}
        />
        <Callout icon={Info} title="No baseline → no guarding">
          Omitting <Code>{"{ baseline }"}</Code> (or having no guarded tools)
          keeps execution exactly as before — this is fully backward-compatible.
        </Callout>
      </DocSection>

      <DocSection title="3 · Render the resolver" kicker="useRegisterStateConflict">
        <Signature>
          {"useRegisterStateConflict(): { show, conflict, approve, reject }"}
        </Signature>
        <p>Mount once inside the provider. It shows one conflict at a time.</p>
        <CodeBlock
          filename="state-conflict-prompt.tsx"
          code={`function StateConflictPrompt() {
  const { show, conflict, approve, reject } = useRegisterStateConflict();
  if (!show) return null;

  return (
    <Modal>
      <p>You changed {conflict.changedKeys.join(", ")} while the agent was working.</p>
      <button onClick={reject}>Keep my version</button>
      <button onClick={approve}>Apply the agent's change</button>
    </Modal>
  );
}`}
        />
        <PropsTable
          rows={[
            { name: "show", type: "boolean", desc: "True while a conflict awaits a decision." },
            { name: "conflict", type: "{ toolName, changedKeys, base, current, proposedArgs }", desc: "What changed and what the agent wants to write." },
            { name: "approve()", type: "() => void", desc: "Apply the agent's change — run the handler with its args." },
            { name: "reject()", type: "() => void", desc: "Keep the user's version — skip the handler, tell the agent." },
          ]}
        />
      </DocSection>

      <DocSection title="What each choice does" kicker="Resolution">
        <p>
          The library never writes your store directly — it only decides whether
          to invoke the tool&apos;s own handler.
        </p>
        <PropsTable
          rows={[
            { name: "approve()", type: "agent wins", desc: "Handler runs with the agent's args → your store is written; agent gets normal success." },
            { name: "reject()", type: "user wins", desc: "Handler skipped; agent gets { status: \"aborted_state_changed\", current } and re-reasons next turn." },
          ]}
        />
        <Callout icon={ShieldCheck} title="Safe by default">
          With no resolver mounted — or if it unmounts mid-prompt, or the session
          is cancelled — the user&apos;s version is kept and the agent is told. A
          user edit is never silently clobbered.
        </Callout>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Shared State",
              desc: "Registering the app-state slices you guard",
              href: "/docs/shared-state",
            },
            {
              title: "Frontend Tool Calls example",
              desc: "Guarded onboarding conflict, live",
              href: "/examples/frontend-tool-calls",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
