"use client";

import { Database, PackageSearch } from "lucide-react";

import { useDataQueryStore } from "@/features/data-query/store";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  rfq_sent: "RFQ sent",
  in_negotiation: "In negotiation",
  awarded: "Awarded",
};

/** Renders the latest `list_rfqs` results as a table (fed by the tool's onResults). */
export function RfqResults() {
  const results = useDataQueryStore((s) => s.results);

  if (!results) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="glass-soft flex size-12 items-center justify-center rounded-2xl text-muted-foreground">
          <PackageSearch className="size-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold tracking-tight">No results yet</h2>
        <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
          Ask the assistant to list or filter RFQs. Matches the agent fetches
          through the <span className="font-mono text-[12px]">list_rfqs</span> tool
          will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-[var(--glass-border)] px-4 py-3">
        <Database className="size-4 text-muted-foreground" />
        <span className="text-sm font-semibold tracking-tight">Results</span>
        <span className="glass-soft ml-auto rounded-full px-2.5 py-0.5 text-[11px] text-muted-foreground">
          {results.rows.length} row(s)
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.1em] text-muted-foreground/70">
              <th className="px-2 py-1.5 font-medium">Title</th>
              <th className="px-2 py-1.5 font-medium">Status</th>
              <th className="px-2 py-1.5 font-medium">Supplier</th>
              <th className="px-2 py-1.5 font-medium">Region</th>
              <th className="px-2 py-1.5 text-right font-medium">Items</th>
              <th className="px-2 py-1.5 font-medium">Bids close</th>
            </tr>
          </thead>
          <tbody>
            {results.rows.map((r) => (
              <tr key={r.id} className="border-t border-[var(--glass-border)] align-top">
                <td className="px-2 py-2 font-medium">{r.title}</td>
                <td className="px-2 py-2">
                  <span className="glass-soft rounded-full px-2 py-0.5 text-[11px] whitespace-nowrap">
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </td>
                <td className="px-2 py-2">{r.bid.supplier.name}</td>
                <td className="px-2 py-2 text-muted-foreground">{r.region || "—"}</td>
                <td className="px-2 py-2 text-right tabular-nums">{r.items.length}</td>
                <td className="px-2 py-2 whitespace-nowrap text-muted-foreground">
                  {new Date(r.bidding_end_date).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
