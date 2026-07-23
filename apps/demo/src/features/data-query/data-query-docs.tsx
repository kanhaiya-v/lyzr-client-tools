import { Info, ShieldCheck } from "lucide-react";

import {
  Callout,
  Code,
  DocLinks,
  DocSection,
  PropsTable,
  Signature,
} from "@/components/docs/doc-kit";
import { CodeBlock } from "@/components/docs/code-block";

/**
 * "Documentation" tab for the Data Query example — explains the config-driven
 * generic list tool (createListTool), the agent, and the round-trip.
 */
export function DataQueryDocs() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-12 px-6 py-10 md:px-10">
        <header className="animate-fade-up">
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground/70">
            Example · How it works
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            A generic, config-driven data tool
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
            The agent in the Preview lists and filters RFQs through a single tool
            built with <Code>createListTool</Code> — you declare the filterable
            fields once and the parameter schema and the filter/sort/paginate
            handler are generated. No per-dataset schema or handler code.
          </p>
        </header>

        <DocSection title="One config, no handler code" kicker="createListTool">
          <p>
            Instead of hand-writing a Zod schema and a filter handler per
            dataset, you pass a field spec. Each field maps to a query parameter
            the agent can use; <Code>path</Code> supports nested and array
            access (<Code>[]</Code> = &quot;some element matches&quot;).
          </p>
          <CodeBlock
            filename="rfq-tools.tsx"
            code={`useRegisterLyzrClientTool(
  createListTool({
    name: "list_rfqs",
    description: "List RFQs with optional filters.",
    source: getRfqs,
    fields: [
      { key: "status",   path: "status",            type: "enum", enum: RFQ_STATUS },
      { key: "supplier", path: "bid.supplier.name", type: "string", match: "contains" },
      { key: "category", path: "items[].category",  type: "string", match: "contains" },
      { key: "created",  path: "created_at",        type: "date",   match: "range" },
    ],
    sortable: ["created_at", "title"],
    project: (r) => ({ id: r.id, title: r.title, status: r.status }),
    onResults: (rows) => setResults(rows),  // render the table
  }),
);`}
          />
          <p>
            The library turns that into the <Code>client_tools</Code> schema the
            agent sees — enums, a <Code>created_from</Code>/<Code>created_to</Code>{" "}
            range pair, <Code>sort_by</Code>/<Code>limit</Code> — so the agent
            filters on the exact keys you exposed and nothing it invents.
          </p>
        </DocSection>

        <DocSection title="The turn, end to end" kicker="Round-trip">
          <PropsTable
            rows={[
              { name: "1 · Ask", type: "user", desc: "e.g. “open RFQs from IT Outlet”." },
              { name: "2 · Call", type: "agent", desc: "Emits list_rfqs with filters built from the exposed fields." },
              { name: "3 · Run", type: "engine", desc: "createListTool's handler filters/sorts/paginates source() and projects the rows." },
              { name: "4 · Render", type: "onResults", desc: "The matches populate the results table." },
              { name: "5 · Reply", type: "agent", desc: "Summarizes the results in prose." },
            ]}
          />
          <Callout icon={Info} title="The engine handles the nesting">
            <Code>items[].category</Code> fans the array out and matches if any
            item qualifies; <Code>bid.supplier.name</Code> reaches into the
            nested object. You never write path-walking code.
          </Callout>
        </DocSection>

        <DocSection title="Isolated tools, own agent" kicker="Setup">
          <p>
            This example mounts its <em>own</em>{" "}
            <Code>LyzrClientToolsProvider</Code>, so the only tool exposed here is{" "}
            <Code>list_rfqs</Code> — the workflow tools from the other example
            live in a separate registry and don&apos;t leak in. Requests are
            routed to a dedicated <strong>Data Query Assistant</strong> agent via
            an <Code>agentKey</Code>; its id stays server-side.
          </p>
          <Callout icon={ShieldCheck} title="No secrets in the client">
            The agent id and API key are resolved in the server proxy from
            environment variables — never shipped to the browser.
          </Callout>
        </DocSection>

        <DocSection title="For large datasets" kicker="Note">
          <p>
            Here the engine filters an in-memory array in the browser (great for
            small/medium data). Keep the same field spec but point{" "}
            <Code>source</Code> at your backend to delegate filtering — the tool
            surface the agent sees stays identical.
          </p>
        </DocSection>

        <DocSection title="Read the full docs">
          <Signature>import {"{ createListTool }"} from &quot;lyzr-client-tools&quot;;</Signature>
          <DocLinks
            links={[
              {
                title: "Registering Tools",
                desc: "useRegisterLyzrClientTool in depth",
                href: "/docs/registering-tools",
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
