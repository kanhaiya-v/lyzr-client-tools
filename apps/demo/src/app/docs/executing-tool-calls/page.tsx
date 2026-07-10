import { Lightbulb } from "lucide-react";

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

export default function ExecutingToolCallsDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Executing Calls"
      lede="useExecuteClientToolCalls takes the tool_calls array from an agent response, runs each tool via the registry, and returns Lyzr tool-result messages in the same order — ready to append to the conversation and send back."
    >
      <DocSection title="useExecuteClientToolCalls" kicker="Hook">
        <Signature>
          {"useExecuteClientToolCalls(): (calls: LyzrToolCall[]) => Promise<LyzrToolResult[]>"}
        </Signature>
        <p>
          For each call it parses <Code>function.arguments</Code> (JSON), runs
          the matching tool&apos;s handler, and wraps the return value into a{" "}
          <Code>{'{ role: "tool", ... }'}</Code> message. Calls run concurrently
          but results come back <strong>in input order</strong>. A failing tool
          yields an error-message result instead of rejecting the whole batch.
        </p>
        <CodeBlock
          filename="use-send-message.ts"
          code={`const executeClientToolCalls = useExecuteClientToolCalls();

// inside your round-trip loop:
const toolResults = await executeClientToolCalls(result.clientToolCalls);
appendHistory(toolResults);          // add to the conversation
result = await sendToAgent({ messages: history }); // loop until a text reply`}
        />
      </DocSection>

      <DocSection title="Input & output shapes" kicker="Types">
        <p>
          Input — a tool call exactly as the chat/stream API emits it:
        </p>
        <CodeBlock
          filename="LyzrToolCall"
          lang="ts"
          code={`type LyzrToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string }; // arguments is JSON text
};`}
        />
        <p>Output — a tool-result message in the Lyzr messages schema:</p>
        <CodeBlock
          filename="LyzrToolResult"
          lang="ts"
          code={`type LyzrToolResult = {
  role: "tool";
  tool_call_id: string;  // pairs the result back to its call
  name: "local_tool";    // fixed marker for client-side results
  content: string;       // the handler's return, coerced to a string
};`}
        />
        <PropsTable
          rows={[
            {
              name: "string return",
              type: "→ content",
              desc: "Used verbatim as the result content.",
            },
            {
              name: "object return",
              type: "→ JSON.stringify",
              desc: "Serialized so the agent can read the data.",
            },
            {
              name: "no / null return",
              type: '→ "Tool executed…"',
              desc: "A generic success message.",
            },
            {
              name: "thrown error",
              type: "→ error message",
              desc: "Surfaced as content so the agent can react; the batch continues.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="Ordering & pairing" kicker="Note">
        <Callout icon={Lightbulb} title="Results pair by tool_call_id">
          The agent matches each result to its call by <Code>tool_call_id</Code>,
          not by position — but the returned array is still ordered to match the
          input, so it&apos;s safe to zip or append directly.
        </Callout>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Human-in-the-Loop",
              desc: "Pause a handler for user input mid-call",
              href: "/docs/human-in-the-loop",
            },
            {
              title: "Live example",
              desc: "See the full round-trip in the demo",
              href: "/examples/frontend-tool-calls",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
