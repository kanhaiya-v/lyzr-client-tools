import { Lightbulb } from "lucide-react";

import {
  Callout,
  Code,
  DocLinks,
  DocPage,
  DocSection,
} from "@/components/docs/doc-kit";
import { CodeBlock } from "@/components/docs/code-block";

export default function GettingStarted() {
  return (
    <DocPage
      eyebrow="Get Started"
      title="Installation"
      lede="Add lyzr-client-tools to a React 19 app, wrap it in the provider, and register your first tool. The library is headless — it manages tools; you keep the network."
    >
      <DocSection title="Install" kicker="Step 1">
        <p>
          Install the package and a{" "}
          <a
            className="underline underline-offset-2"
            href="https://standardschema.dev"
            target="_blank"
            rel="noreferrer"
          >
            Standard Schema
          </a>{" "}
          library for typing tool parameters. Zod v4 is the easiest choice.
        </p>
        <CodeBlock
          filename="terminal"
          lang="bash"
          code={`npm install lyzr-client-tools zod`}
        />
        <p>
          <Code>react</Code> and <Code>react-dom</Code> (v19) are peer
          dependencies you already have in your app.
        </p>
      </DocSection>

      <DocSection title="Wrap your app in the provider" kicker="Step 2">
        <p>
          Every hook reads from the nearest{" "}
          <Code>&lt;LyzrClientToolsProvider&gt;</Code>. Each provider owns its
          own registry and interaction controller, so mount it once near the
          root of the subtree that uses tools.
        </p>
        <CodeBlock
          filename="providers.tsx"
          code={`import { LyzrClientToolsProvider } from "lyzr-client-tools";

export function Providers({ children }) {
  return <LyzrClientToolsProvider>{children}</LyzrClientToolsProvider>;
}`}
        />
      </DocSection>

      <DocSection title="Register a tool" kicker="Step 3">
        <p>
          Anywhere inside the provider, register a tool for the lifetime of the
          component. Give it a name, a description, a Standard Schema for its
          parameters, and a handler.
        </p>
        <CodeBlock
          filename="theme-tools.tsx"
          code={`import { z } from "zod";
import { useRegisterLyzrClientTool } from "lyzr-client-tools";

export function ThemeTools() {
  useRegisterLyzrClientTool({
    name: "set_theme",
    type: "function",
    description: "Switch the app between light and dark mode.",
    parameters: z.object({
      mode: z.enum(["light", "dark"]).describe("The theme to apply"),
    }),
    handler: ({ mode }) => {
      document.documentElement.dataset.theme = mode;
      return \`Theme set to \${mode}.\`;
    },
  });

  return null; // a headless registrar renders nothing
}`}
        />
      </DocSection>

      <DocSection title="Use it in a request" kicker="Step 4">
        <p>
          Read the generated <Code>client_tools</Code> and send them with your
          own fetch. When the agent asks for a tool call, execute it and send
          the result back.
        </p>
        <CodeBlock
          filename="use-chat.tsx"
          code={`const getClientTools = useClientToolsSchema();
const executeClientToolCalls = useExecuteClientToolCalls();

// 1. expose tools to the agent
const res = await sendToAgent({ message, client_tools: getClientTools() });

// 2. run any tool calls it returns, send results back
if (res.tool_calls?.length) {
  const results = await executeClientToolCalls(res.tool_calls);
  await sendToAgent({ messages: [...history, ...results] });
}`}
        />
        <Callout icon={Lightbulb} title="The library never fetches">
          Transport is yours — chat API, stream API, or a proxy backend.
          lyzr-client-tools produces the payloads and consumes the tool calls;
          it never touches the network.
        </Callout>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Provider",
              desc: "LyzrClientToolsProvider & useLyzrClientTools",
              href: "/docs/provider",
            },
            {
              title: "Registering Tools",
              desc: "The full useRegisterLyzrClientTool API",
              href: "/docs/registering-tools",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
