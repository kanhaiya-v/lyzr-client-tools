import { create } from "zustand";

/** The workflows the workspace supports (besides the idle "none" state). */
export const SUPPORTED_WORKFLOWS = [
  "customer_onboarding",
  "customer_information",
] as const;

export type Workflow = (typeof SUPPORTED_WORKFLOWS)[number];

/** Which workflow is currently active in the workspace ("none" = idle). */
export type WorkflowId = "none" | Workflow;

/** Lifecycle status of the active workflow. */
export type WorkflowStatus = "in_progress" | "completed" | "failed";

/**
 * Global workspace store. Tracks ONLY the active workflow and its status —
 * workflow-specific data lives in that workflow's own store (e.g. the
 * onboarding store, the customer-information store). The sidebar renders based on
 * `activeWorkflow`.
 */
type WorkspaceStore = {
  activeWorkflow: WorkflowId;
  status: WorkflowStatus;
  /** Switch the active workflow (defaults its status to in_progress). */
  setWorkflow: (workflow: WorkflowId, status?: WorkflowStatus) => void;
  /** Update the status of the active workflow. */
  setStatus: (status: WorkflowStatus) => void;
  reset: () => void;
};

export const useWorkspaceStore = create<WorkspaceStore>((set) => ({
  activeWorkflow: "none",
  status: "in_progress",
  setWorkflow: (workflow, status = "in_progress") =>
    set({ activeWorkflow: workflow, status }),
  setStatus: (status) => set({ status }),
  reset: () => set({ activeWorkflow: "none", status: "in_progress" }),
}));

export type WorkspaceSnapshot = {
  activeWorkflow: WorkflowId;
  status: WorkflowStatus;
};

/** Serializable snapshot of the global workspace store (for app_state). */
export function getWorkspaceSnapshot(): WorkspaceSnapshot {
  const { activeWorkflow, status } = useWorkspaceStore.getState();
  return { activeWorkflow, status };
}

if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
  (window as unknown as { workspace: typeof useWorkspaceStore }).workspace =
    useWorkspaceStore;
}
