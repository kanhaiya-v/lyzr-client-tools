import {
  Code,
  DocLinks,
  DocPage,
  DocSection,
  Signature,
} from "@/components/docs/doc-kit";
import { CodeBlock } from "@/components/docs/code-block";

export default function ToolPayloadsDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Tool Payloads"
      lede="Two hooks turn your registered tools into the two payloads Lyzr accepts: the full client_tools schema and the compact tool_call_description. Both are imperative getters — call them when you build a request to read the latest tools."
    >
      <DocSection title="useClientToolsSchema" kicker="Hook">
        <Signature>
          {"useClientToolsSchema(): () => ClientToolSchema[]"}
        </Signature>
        <p>
          Returns a stable getter for the OpenAI-format <Code>client_tools</Code>{" "}
          array — one entry per registered tool, with its JSON-Schema
          parameters. Send this to the agent so it knows what it can call.
        </p>
        <CodeBlock
          filename="usage.tsx"
          code={`const getClientTools = useClientToolsSchema();

await sendToAgent({ message, client_tools: getClientTools() });`}
        />
        <p>Each entry looks like:</p>
        <CodeBlock
          filename="ClientToolSchema"
          lang="json"
          code={`{
  "type": "function",
  "function": {
    "name": "set_active_workflow",
    "description": "Open a workflow in the workspace.",
    "parameters": {
      "type": "object",
      "properties": {
        "workflow": { "type": "string", "enum": ["onboarding", "info"] }
      },
      "required": ["workflow"]
    }
  }
}`}
        />
      </DocSection>

      <DocSection title="useClientToolsDescription" kicker="Hook">
        <Signature>
          {"useClientToolsDescription(): () => ToolCallDescription[]"}
        </Signature>
        <p>
          Returns a stable getter for a compact description of each tool —{" "}
          <Code>name</Code>, <Code>description</Code>, and a flat{" "}
          <Code>input_schema</Code> mapping each argument to a short type string
          (surfacing enums and array shapes). Handy inside{" "}
          <Code>system_prompt_variables.tool_call_description</Code>.
        </p>
        <CodeBlock
          filename="usage.tsx"
          code={`const getToolDescriptions = useClientToolsDescription();

await sendToAgent({
  message,
  system_prompt_variables: {
    tool_call_description: getToolDescriptions(),
  },
});`}
        />
        <p>Each entry looks like:</p>
        <CodeBlock
          filename="ToolCallDescription"
          lang="json"
          code={`{
  "name": "set_active_workflow",
  "description": "Open a workflow in the workspace.",
  "input_schema": {
    "workflow": "string (one of: onboarding, info)",
    "status": "string"
  }
}`}
        />
      </DocSection>

      <DocSection title="Why imperative getters?" kicker="Note">
        <p>
          Both hooks return a function rather than a value on purpose. Tools
          mount and unmount as the UI changes; calling the getter at request
          time always reflects the tools registered <em>right now</em>, without
          subscribing your component to every registry change.
        </p>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Shared State",
              desc: "Share app_state & subagent scope with the agent",
              href: "/docs/shared-state",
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
