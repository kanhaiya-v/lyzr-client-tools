"use client";

import { z } from "zod";
import { useRegisterLyzrClientTool } from "lyzr-client-tools";

import {
  SUPPORTED_WORKFLOWS,
  useWorkspaceStore,
  type WorkflowStatus,
} from "@/store/workspace-store";

const STATUSES: WorkflowStatus[] = ["in_progress", "completed", "failed"];

/**
 * Always-mounted registrar for the global workspace control tool. Sets the
 * active workflow (which decides what the sidebar shows) and its status only —
 * workflow-specific data is handled by that workflow's own tool. Renders nothing.
 */
export function WorkspaceTools() {
  useRegisterLyzrClientTool({
    name: "set_active_workflow",
    type: "function",
    description:
      "Set the active workspace workflow: 'customer_onboarding' (opens the " +
      "onboarding form), 'customer_information' (shows the customer data view), " +
      "or 'none' (welcome screen). Optionally set 'status' " +
      "(in_progress | completed | failed) for the active workflow.",
    parameters: z.object({
      workflow: z
        .enum(["none", ...SUPPORTED_WORKFLOWS])
        .describe("The workflow to activate."),
      status: z
        .enum(["in_progress", "completed", "failed"])
        .describe("Status of the active workflow.")
        .optional(),
    }),
    handler: (args) => {
      const workspace = useWorkspaceStore.getState();

      const status =
        typeof args.status === "string" &&
        (STATUSES as string[]).includes(args.status)
          ? (args.status as WorkflowStatus)
          : undefined;

      const workflow =
        typeof args.workflow === "string" &&
        (["none", ...SUPPORTED_WORKFLOWS] as string[]).includes(args.workflow)
          ? (args.workflow as (typeof SUPPORTED_WORKFLOWS)[number] | "none")
          : "none";

      workspace.setWorkflow(workflow, status);
      return `Active workflow set to "${workflow}"${
        status ? ` (status: ${status})` : ""
      }.`;
    },
  });

  return null;
}
