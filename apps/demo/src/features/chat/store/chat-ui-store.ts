import { create } from "zustand";

/**
 * UI state for the chat workspace. The sidebar follows the active workflow
 * (opened/closed automatically by ChatLayout), but the user can still toggle
 * it manually while a workflow is active. Starts closed — no workflow yet.
 */
type ChatUiState = {
  isSidebarOpen: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
};

export const useChatUiStore = create<ChatUiState>((set) => ({
  isSidebarOpen: false,
  openSidebar: () => set({ isSidebarOpen: true }),
  closeSidebar: () => set({ isSidebarOpen: false }),
  toggleSidebar: () =>
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
}));
