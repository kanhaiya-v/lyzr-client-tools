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

export default function RegisteringToolsDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Registering Tools"
      lede="useRegisterLyzrClientTool declares a tool for the lifetime of the calling component — registered on mount, removed on unmount — so the tools available to the agent always match what's on screen."
    >
      <DocSection title="useRegisterLyzrClientTool" kicker="Hook">
        <Signature>
          {"useRegisterLyzrClientTool<T>(tool: LyzrClientTool<T>, deps?): void"}
        </Signature>
        <p>
          Call it inside any component under the provider. The tool is added on
          mount and removed on cleanup; it re-registers only when the
          tool&apos;s name/group or the optional <Code>deps</Code> change.
        </p>
        <CodeBlock
          filename="workspace-tools.tsx"
          code={`import { z } from "zod";
import { useRegisterLyzrClientTool } from "lyzr-client-tools";

useRegisterLyzrClientTool({
  name: "set_active_workflow",
  type: "function",
  description: "Open a workflow in the workspace.",
  parameters: z.object({
    workflow: z.enum(["onboarding", "info"]).describe("Workflow to open"),
    status: z.enum(["in_progress", "completed"]).optional(),
  }),
  handler: ({ workflow, status }) => {
    openWorkflow(workflow, status);
    return \`Opened \${workflow}.\`;
  },
});`}
        />
      </DocSection>

      <DocSection title="The tool object" kicker="LyzrClientTool">
        <PropsTable
          rows={[
            {
              name: "name",
              type: "string",
              required: true,
              desc: "Unique tool name the agent calls.",
            },
            {
              name: "type",
              type: '"function"',
              required: true,
              desc: "Always \"function\".",
            },
            {
              name: "description",
              type: "string",
              required: true,
              desc: "What the tool does — shown to the agent.",
            },
            {
              name: "parameters",
              type: "StandardSchemaV1",
              desc: "A Standard Schema (Zod/Valibot/ArkType). Converted to JSON Schema. Omit for no-arg tools.",
            },
            {
              name: "handler",
              type: "(args: T) => unknown",
              required: true,
              desc: "Runs the tool. Args are the parsed JSON. Return a string (becomes the tool result) or a value.",
            },
            {
              name: "groupName",
              type: "string",
              desc: "Optional namespace, so the same name can exist in different groups.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="Typed parameters" kicker="Standard Schema">
        <p>
          <Code>parameters</Code> accepts any{" "}
          <a
            className="underline underline-offset-2"
            href="https://standardschema.dev"
            target="_blank"
            rel="noreferrer"
          >
            Standard Schema
          </a>{" "}
          that emits JSON Schema natively — Zod v4+, Valibot v1+, or ArkType
          v2+. The schema&apos;s output type flows into <Code>handler</Code>, so{" "}
          <Code>args</Code> is fully typed. Field <Code>.describe()</Code> calls
          become descriptions in the schema sent to the agent.
        </p>
        <CodeBlock
          filename="typed-args.tsx"
          code={`parameters: z.object({
  email: z.string().email().describe("Customer email"),
  tags: z.array(z.string()).optional(),
}),
handler: (args) => {
  //     ^? { email: string; tags?: string[] }
  save(args.email, args.tags);
},`}
        />
        <Callout icon={Lightbulb} title="Read fresh state in the handler">
          The handler is captured at registration. If it needs live state,
          read it fresh inside the handler (e.g. a store&apos;s{" "}
          <Code>getState()</Code>) rather than closing over rendered values —
          or list those values in <Code>deps</Code> to re-register.
        </Callout>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Tool Payloads",
              desc: "Turn tools into client_tools & descriptions",
              href: "/docs/tool-payloads",
            },
            {
              title: "Executing Calls",
              desc: "Run the agent's tool calls",
              href: "/docs/executing-tool-calls",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
