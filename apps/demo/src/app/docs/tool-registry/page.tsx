import {
  Code,
  DocLinks,
  DocPage,
  DocSection,
  PropsTable,
  Signature,
} from "@/components/docs/doc-kit";
import { CodeBlock } from "@/components/docs/code-block";

export default function ToolRegistryDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Tool Registry"
      lede="ToolRegistry is the framework-agnostic core: it holds your tools and produces the payloads Lyzr expects. useToolRegistry hands you the instance from the provider."
    >
      <DocSection title="useToolRegistry" kicker="Hook">
        <Signature>{"useToolRegistry(): ToolRegistry"}</Signature>
        <p>
          Returns the current provider&apos;s <Code>ToolRegistry</Code>. Most
          apps won&apos;t call registry methods directly — the focused hooks do
          — but it&apos;s the escape hatch when you need imperative access.
        </p>
        <CodeBlock
          filename="usage.tsx"
          code={`const registry = useToolRegistry();
registry.getToolSchemas();          // OpenAI-format client_tools
registry.getToolCallDescriptions(); // compact descriptions
await registry.execute("set_theme", { mode: "dark" });`}
        />
      </DocSection>

      <DocSection title="Methods" kicker="ToolRegistry">
        <PropsTable
          rows={[
            {
              name: "register(tool)",
              type: "(LyzrClientTool) => void",
              desc: "Add a tool. Throws if a tool with the same name + group already exists.",
            },
            {
              name: "unregister(name, group?)",
              type: "(string, string?) => void",
              desc: "Remove a tool by name (and optional group).",
            },
            {
              name: "getTool(name, group?)",
              type: "(string, string?) => LyzrClientTool?",
              desc: "Look up a single registered tool.",
            },
            {
              name: "tools",
              type: "readonly LyzrClientTool[]",
              desc: "All currently registered tools.",
            },
            {
              name: "getToolSchemas()",
              type: "() => ClientToolSchema[]",
              desc: "Every tool as an OpenAI-format client_tools entry.",
            },
            {
              name: "getToolCallDescriptions()",
              type: "() => ToolCallDescription[]",
              desc: "Every tool as a compact { name, description, input_schema } entry.",
            },
            {
              name: "execute(name, args, group?)",
              type: "(string, unknown, string?) => Promise<unknown>",
              desc: "Run a tool's handler with parsed args. Rejects if the tool isn't registered.",
            },
            {
              name: "subscribe(listener)",
              type: "(fn) => () => void",
              desc: "Observe registry changes (used internally for reactivity).",
            },
            {
              name: "getVersion()",
              type: "() => number",
              desc: "Monotonic counter, bumped on every change.",
            },
          ]}
        />
      </DocSection>

      <DocSection title="Types" kicker="Reference">
        <p>
          A registered tool has this shape (see{" "}
          <Code>Registering Tools</Code> for the details):
        </p>
        <CodeBlock
          filename="types.ts"
          code={`type LyzrClientTool<T = Record<string, unknown>> = {
  name: string;
  description: string;
  type: "function";
  parameters?: StandardSchemaV1<unknown, T>; // Zod / Valibot / ArkType
  handler: (args: T) => unknown | Promise<unknown>;
  groupName?: string;
};`}
        />
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Registering Tools",
              desc: "useRegisterLyzrClientTool in depth",
              href: "/docs/registering-tools",
            },
            {
              title: "Tool Payloads",
              desc: "client_tools & tool_call_description",
              href: "/docs/tool-payloads",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
