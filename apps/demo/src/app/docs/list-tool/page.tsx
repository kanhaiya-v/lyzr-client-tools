import { Info } from "lucide-react";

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

export default function ListToolDoc() {
  return (
    <DocPage
      eyebrow="Client Tools"
      title="List Tool"
      lede="createListTool builds a ready-to-register client tool for listing a collection with agent-supplied filters, sorting, and pagination — from a field spec. Declare which fields are queryable once; the parameter schema and the filter/sort/paginate handler are generated for you."
    >
      <DocSection title="createListTool" kicker="Factory">
        <Signature>
          {"createListTool<T>(config): LyzrClientTool"}
        </Signature>
        <p>
          Returns a normal <Code>LyzrClientTool</Code> you register with{" "}
          <Code>useRegisterLyzrClientTool</Code>. No zod required — the parameter
          schema is generated directly from your fields.
        </p>
        <CodeBlock
          filename="rfq-tools.tsx"
          code={`import { useRegisterLyzrClientTool, createListTool } from "lyzr-client-tools";

const RFQ_STATUS = ["draft", "rfq_sent", "in_negotiation", "awarded"] as const;

useRegisterLyzrClientTool(
  createListTool({
    name: "list_rfqs",
    description: "List procurement RFQs with optional filters.",
    source: getRfqs,                       // () => T[] | Promise<T[]>
    fields: [
      { key: "status",   path: "status",            type: "enum", enum: RFQ_STATUS },
      { key: "supplier", path: "bid.supplier.name", type: "string", match: "contains" },
      { key: "category", path: "items[].category",  type: "string", match: "contains" },
      { key: "created",  path: "created_at",        type: "date",   match: "range" },
    ],
    sortable: ["created_at", "title"],
    project: (r) => ({ id: r.id, title: r.title, status: r.status }),
    defaultLimit: 20,
    onResults: (rows) => renderTable(rows),  // optional: push to your UI
  }),
);`}
        />
      </DocSection>

      <DocSection title="Field spec" kicker="ListField">
        <p>
          Each field becomes a query parameter the agent can use. <Code>path</Code>{" "}
          is a dot path into each row and supports <Code>[]</Code> to fan out
          arrays — a match succeeds if <em>any</em> element qualifies.
        </p>
        <PropsTable
          rows={[
            { name: "key", type: "string", required: true, desc: "Parameter name the agent filters by." },
            { name: "path", type: "string", required: true, desc: "Dot path into the row; `[]` fans out arrays (e.g. items[].category)." },
            { name: "type", type: "string | number | boolean | date | enum", required: true, desc: "Value type; drives the generated param + comparison." },
            { name: "match", type: "eq | contains | range | in", desc: "Defaults: string→contains, number/date→range, enum/boolean→eq." },
            { name: "enum", type: "readonly string[]", desc: "Allowed values for type: \"enum\"." },
            { name: "description", type: "string", desc: "Shown to the agent in the generated schema." },
          ]}
        />
        <Callout icon={Info} title="Range and array handling are automatic">
          A <Code>range</Code> field generates <Code>{"<key>_from"}</Code> /{" "}
          <Code>{"<key>_to"}</Code> params; an array <Code>path</Code> matches if
          any element qualifies. You never write path-walking or operator code.
        </Callout>
      </DocSection>

      <DocSection title="Config" kicker="ListToolConfig">
        <PropsTable
          rows={[
            { name: "name / description", type: "string", required: true, desc: "The tool's name and description." },
            { name: "source", type: "() => T[] | Promise<T[]>", required: true, desc: "Where rows come from — a store, an API, anything." },
            { name: "fields", type: "ListField[]", required: true, desc: "The queryable fields (above)." },
            { name: "sortable", type: "readonly string[]", desc: "Paths the agent may sort by (adds sort_by / sort_order)." },
            { name: "project", type: "(row: T) => unknown", desc: "Shape each result — keep it compact to save context." },
            { name: "defaultLimit / maxLimit", type: "number", desc: "Page size default and hard cap." },
            { name: "onResults", type: "(rows: T[]) => void", desc: "Called with the page — e.g. to render a table." },
          ]}
        />
      </DocSection>

      <DocSection title="What the agent receives" kicker="Generated">
        <p>
          The fields above produce the <Code>client_tools</Code> schema, with
          enums, the range pair, and sort/pagination params added:
        </p>
        <CodeBlock
          filename="generated parameters"
          lang="json"
          code={`{
  "status": "string (one of: draft, rfq_sent, in_negotiation, awarded)",
  "supplier": "string", "category": "string",
  "created_from": "string", "created_to": "string",
  "sort_by": "string (one of: created_at, title)", "sort_order": "string",
  "limit": "number", "offset": "number"
}`}
        />
        <p>
          The handler returns{" "}
          <Code>{"{ total, offset, returned, results }"}</Code> as a JSON string —
          ready to flow back as a tool result.
        </p>
      </DocSection>

      <DocSection title="Client vs. server" kicker="Note">
        <p>
          The generated handler filters an in-memory array from{" "}
          <Code>source()</Code> — ideal for small/medium data. For large
          datasets, keep the same field spec but point <Code>source</Code> at
          your backend so filtering runs there; the tool surface the agent sees
          is identical.
        </p>
      </DocSection>

      <DocSection title="Next">
        <DocLinks
          links={[
            {
              title: "Registering Tools",
              desc: "The underlying useRegisterLyzrClientTool",
              href: "/docs/registering-tools",
            },
            {
              title: "Data Query example",
              desc: "createListTool driving a live agent",
              href: "/examples/data-query",
            },
          ]}
        />
      </DocSection>
    </DocPage>
  );
}
