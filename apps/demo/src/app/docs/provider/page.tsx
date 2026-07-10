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

export default function ProviderDoc() {
  return (
    <DocPage
      eyebrow="Documentation"
      title="Provider"
      lede="LyzrClientToolsProvider creates a per-instance tool registry, interaction controller, and app-state registry and shares them via context. Every other hook reads from the nearest provider."
    >
      <DocSection title="LyzrClientToolsProvider" kicker="Component">
        <Signature>
          {"<LyzrClientToolsProvider>{children}</LyzrClientToolsProvider>"}
        </Signature>
        <p>
          Takes only <Code>children</Code>. On mount it builds a fresh{" "}
          <Code>ToolRegistry</Code>, <Code>InteractionController</Code>, and{" "}
          <Code>AppStateRegistry</Code> (memoized for the provider&apos;s
          lifetime), so two providers never share tools — useful for isolated
          subtrees or tests.
        </p>
        <CodeBlock
          filename="app/providers.tsx"
          code={`"use client";

import { LyzrClientToolsProvider } from "lyzr-client-tools";

export function Providers({ children }: { children: React.ReactNode }) {
  return <LyzrClientToolsProvider>{children}</LyzrClientToolsProvider>;
}`}
        />
        <Callout icon={TriangleAlert} tone="warn" title="Mount above your tools">
          Any component that calls a tools hook must be a descendant of the
          provider, or the hook throws. Wrap your app (or the relevant subtree)
          once.
        </Callout>
      </DocSection>

      <DocSection title="useLyzrClientTools" kicker="Hook">
        <Signature>
          {"useLyzrClientTools(): { registry, interactions, appState }"}
        </Signature>
        <p>
          The low-level accessor for the context value. Most code uses the
          focused hooks (<Code>useToolRegistry</Code>,{" "}
          <Code>useRegisterLyzrClientTool</Code>, …) instead, but this is here
          when you need the raw instances.
        </p>
        <PropsTable
          rows={[
            {
              name: "registry",
              type: "ToolRegistry",
              desc: "This provider's tool registry instance.",
            },
            {
              name: "interactions",
              type: "InteractionController",
              desc: "This provider's human-in-the-loop controller.",
            },
            {
              name: "appState",
              type: "AppStateRegistry",
              desc: "This provider's shared app-state registry.",
            },
          ]}
        />
        <p>Throws a descriptive error if called outside a provider.</p>
        <CodeBlock
          filename="usage.tsx"
          code={`const { registry, interactions } = useLyzrClientTools();
console.log(registry.tools);        // all registered tools
interactions.cancelAll();           // e.g. on a new session`}
        />
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Tool Registry",
              desc: "The ToolRegistry class & useToolRegistry",
              href: "/docs/tool-registry",
            },
            {
              title: "Registering Tools",
              desc: "Declare tools with useRegisterLyzrClientTool",
              href: "/docs/registering-tools",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
