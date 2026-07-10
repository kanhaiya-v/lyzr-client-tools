import { TriangleAlert } from "lucide-react";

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

export default function HumanInTheLoopDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Human-in-the-Loop"
      lede="Some tool calls need a human — a confirmation, a permission, an input. A tool handler can pause on a Promise, your UI renders and collects a response, and the handler resumes with the value. Two hooks, bridged by a key."
    >
      <DocSection title="How it works" kicker="Concept">
        <p>
          The handler is imperative code running mid-tool-call; your modal lives
          in the React tree. They can&apos;t call each other, so they meet
          through a keyed controller: the handler calls <Code>start(key)</Code>{" "}
          and awaits; a component registered for the same key renders, then
          settles the Promise.
        </p>
        <CodeBlock
          filename="flow"
          lang="text"
          code={`handler → start("k") ─ parks ─▶ show:true ─▶ your modal renders
   ▲                                                    │
   └──────── resolve / reject ◀── user responds ◀───────┘
     (Promise settles, handler resumes with the value)`}
        />
      </DocSection>

      <DocSection title="useToolInteraction" kicker="Hook · trigger">
        <Signature>
          {"useToolInteraction<R>(key): { start, cancel, isActive }"}
        </Signature>
        <p>
          The producer side. Capture <Code>start</Code> in a tool handler and{" "}
          <Code>await</Code> it to pause the round-trip until the user responds.
        </p>
        <PropsTable
          rows={[
            {
              name: "start(payload?)",
              type: "(P) => Promise<R>",
              desc: "Begin the interaction; resolves with the value the UI responds. Rejects if no responder is mounted or one is already running.",
            },
            {
              name: "cancel(reason?)",
              type: "(unknown) => void",
              desc: "Reject the pending interaction for this key.",
            },
            {
              name: "isActive",
              type: "boolean",
              desc: "True while an interaction for this key is in progress.",
            },
          ]}
        />
        <CodeBlock
          filename="submit-tool.tsx"
          code={`const { start } = useToolInteraction("submit-confirm");

useRegisterLyzrClientTool({
  name: "submit_onboarding",
  type: "function",
  description: "Submit onboarding after the user confirms.",
  handler: async () => {
    try {
      await start({ message: "Submit this onboarding?" }); // parks here
    } catch {
      return "User cancelled submission.";
    }
    return submitOnboarding();
  },
});`}
        />
      </DocSection>

      <DocSection title="useRegisterToolInteraction" kicker="Hook · responder">
        <Signature>
          {"useRegisterToolInteraction<R, P>(key): { show, payload, approve, response, reject }"}
        </Signature>
        <p>
          The consumer side. Mount this in the component that draws the prompt —
          anywhere you like. It registers a responder for the key and re-renders
          when an interaction starts or ends.
        </p>
        <PropsTable
          rows={[
            {
              name: "show",
              type: "boolean",
              desc: "True while an interaction is awaiting a response — gate your UI on it.",
            },
            {
              name: "payload",
              type: "P | undefined",
              desc: "Whatever start(key, payload) passed — render your prompt from it.",
            },
            {
              name: "approve(value?)",
              type: "(R) => void",
              desc: "Resolve the Promise (defaults to true — confirm sugar).",
            },
            {
              name: "response(value)",
              type: "(R) => void",
              desc: "Resolve with an explicit value (input, select, …).",
            },
            {
              name: "reject(reason?)",
              type: "(unknown) => void",
              desc: "Reject the Promise — the handler's await throws.",
            },
          ]}
        />
        <CodeBlock
          filename="submit-confirm.tsx"
          code={`function SubmitConfirm() {
  const { show, payload, approve, reject } =
    useRegisterToolInteraction("submit-confirm");
  if (!show) return null;

  return (
    <Modal>
      <p>{payload.message}</p>
      <button onClick={() => approve()}>Submit</button>
      <button onClick={() => reject()}>Cancel</button>
    </Modal>
  );
}`}
        />
      </DocSection>

      <DocSection title="Things to know" kicker="Notes">
        <Callout icon={TriangleAlert} title="A responder must be mounted">
          If <Code>start(key)</Code> runs while no{" "}
          <Code>useRegisterToolInteraction(key)</Code> is mounted, it rejects
          immediately (rather than hanging). One interaction per key at a time —
          a second <Code>start</Code> for the same key also rejects.
        </Callout>
        <p>
          On teardown (a new session, unmounting the responder), call{" "}
          <Code>cancel()</Code> — or <Code>interactions.cancelAll()</Code> from{" "}
          <Code>useLyzrClientTools()</Code> — so any parked Promise rejects and
          the round-trip can&apos;t hang. A responder that unmounts mid-prompt
          auto-rejects its pending interaction.
        </p>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Executing Calls",
              desc: "Where handlers run in the round-trip",
              href: "/docs/executing-tool-calls",
            },
            {
              title: "Live example",
              desc: "See tools + HITL running together",
              href: "/examples/frontend-tool-calls",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
