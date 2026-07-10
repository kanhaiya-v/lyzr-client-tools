import { create } from "zustand";

/**
 * Data for the customer_information workflow (the table shown in the sidebar).
 * Separate from the global workspace store, which only tracks the active
 * workflow + status. Populated by the `set_customer_information` client tool.
 */
type CustomerInformationStore = {
  title: string;
  subtitle: string;
  rows: Record<string, unknown>[];
  setResults: (results: {
    title?: string;
    subtitle?: string;
    rows: Record<string, unknown>[];
  }) => void;
  reset: () => void;
};

export const useCustomerInformationStore = create<CustomerInformationStore>(
  (set) => ({
    title: "",
    subtitle: "",
    rows: [],
    setResults: ({ title = "Results", subtitle = "", rows }) =>
      set({ title, subtitle, rows }),
    reset: () => set({ title: "", subtitle: "", rows: [] }),
  })
);

export type CustomerInformationSnapshot = {
  title: string;
  subtitle: string;
  rows: Record<string, unknown>[];
};

/** Serializable snapshot of the customer_information store (for app_state). */
export function getCustomerInformationSnapshot(): CustomerInformationSnapshot {
  const { title, subtitle, rows } = useCustomerInformationStore.getState();
  return { title, subtitle, rows };
}
