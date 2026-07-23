"use client";

import { LyzrClientToolsProvider } from "lyzr-client-tools";

import { DataQueryPanel } from "@/features/data-query/data-query-panel";
import { RfqResults } from "@/features/data-query/rfq-results";
import { RfqTools } from "@/features/data-query/rfq-tools";

/**
 * Two-pane Data Query workspace: chat on the left, live results table on the
 * right. Wrapped in its *own* LyzrClientToolsProvider so the only tool exposed
 * to the data agent is `list_rfqs` — the global workflow tools live in a
 * separate registry and don't leak in here.
 */
export function DataQueryLayout() {
  return (
    <LyzrClientToolsProvider>
      <RfqTools />
      <div className="h-full p-3">
        <div className="flex h-full gap-3">
          <div className="min-w-0 flex-1">
            <div className="glass-panel h-full overflow-hidden rounded-2xl">
              <DataQueryPanel />
            </div>
          </div>
          <div className="hidden w-[54%] shrink-0 md:block">
            <div className="glass-panel h-full overflow-hidden rounded-2xl">
              <RfqResults />
            </div>
          </div>
        </div>
      </div>
    </LyzrClientToolsProvider>
  );
}
