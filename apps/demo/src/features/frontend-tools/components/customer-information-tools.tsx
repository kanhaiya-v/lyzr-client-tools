"use client";

import { z } from "zod";
import { useRegisterLyzrClientTool } from "lyzr-client-tools";

import { useWorkspaceStore } from "@/store/workspace-store";
import { useCustomerInformationStore } from "@/features/frontend-tools/store/customer-information-store";

/**
 * Always-mounted registrar for the customer_information workflow tool. Sets the
 * table data in the customer-information store and activates that workflow so
 * the table renders in the sidebar. Renders nothing.
 */
export function CustomerInformationTools() {
  useRegisterLyzrClientTool({
    name: "set_customer_information",
    type: "function",
    description:
      "Display customer information as a table in the workspace. Provide " +
      "'title', 'subtitle', and 'data' (an array of row objects whose keys " +
      "become the table columns). This populates the customer_information view " +
      "and shows it.",
    parameters: z.object({
      title: z.string().describe("Heading shown above the table.").optional(),
      subtitle: z
        .string()
        .describe("Sub-heading shown above the table.")
        .optional(),
      data: z
        .array(
          z.object({
            full_name: z.string().describe("Customer's full name").optional(),
            email: z.string().describe("Customer's email address").optional(),
            company: z
              .string()
              .describe("Customer's company / organization")
              .optional(),
            role: z.string().describe("Customer's role or title").optional(),
            team_size: z
              .string()
              .describe("Team-size bucket (e.g. 1-10, 11-50, 51-200, 200+)")
              .optional(),
            use_case: z
              .string()
              .describe("Customer's primary use case")
              .optional(),
          })
        )
        .describe(
          "The customer records to display — one object per table row, " +
            "typically the rows returned by the customers API. Each object's " +
            "keys become the table columns."
        ),
    }),
    handler: (args) => {
      const rows = Array.isArray(args.data)
        ? (args.data as Record<string, unknown>[])
        : [];

      useCustomerInformationStore.getState().setResults({
        title: typeof args.title === "string" ? args.title : "Results",
        subtitle: typeof args.subtitle === "string" ? args.subtitle : "",
        rows,
      });
      useWorkspaceStore.getState().setWorkflow("customer_information", "completed");

      return `Showing ${rows.length} customer record(s) in the customer information view.`;
    },
  });

  return null;
}
