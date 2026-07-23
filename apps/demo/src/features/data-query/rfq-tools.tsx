"use client";

import { useRegisterLyzrClientTool, createListTool } from "lyzr-client-tools";

import { getRfqs, type Rfq } from "@/features/data-query/data/rfqs";
import { useDataQueryStore } from "@/features/data-query/store";

const RFQ_STATUS = ["draft", "rfq_sent", "in_negotiation", "awarded"] as const;

/**
 * Registers the `list_rfqs` client tool with the nearest provider using the
 * generic `createListTool` factory — declare the filterable fields once and the
 * parameter schema + filter/sort/paginate handler are generated. `onResults`
 * pushes the matches into the store so they render as a table. Renders nothing.
 */
export function RfqTools() {
  useRegisterLyzrClientTool(
    createListTool<Rfq>({
      name: "list_rfqs",
      description:
        "List procurement RFQs with optional filters (status, supplier, item " +
        "category, region, title, creation date). Returns a compact summary of " +
        "each match; omit filters to list all.",
      source: getRfqs,
      fields: [
        { key: "status", path: "status", type: "enum", enum: RFQ_STATUS, description: "RFQ status" },
        { key: "region", path: "region", type: "string", match: "eq", description: "Region, e.g. India" },
        { key: "supplier", path: "bid.supplier.name", type: "string", match: "contains", description: "Bid supplier name" },
        { key: "category", path: "items[].category", type: "string", match: "contains", description: "Item category" },
        { key: "item", path: "items[].name", type: "string", match: "contains", description: "Item name" },
        { key: "title", path: "title", type: "string", match: "contains", description: "RFQ title" },
        { key: "created", path: "created_at", type: "date", match: "range", description: "Creation date" },
      ],
      sortable: ["created_at", "updated_at", "bidding_end_date", "title"],
      project: (r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        region: r.region || null,
        supplier: r.bid.supplier.name,
        items: r.items.length,
        bidding_end_date: r.bidding_end_date,
      }),
      defaultLimit: 20,
      onResults: (rows) =>
        useDataQueryStore.getState().setResults(`${rows.length} RFQ(s)`, rows),
    })
  );

  return null;
}
