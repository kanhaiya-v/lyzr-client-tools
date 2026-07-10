"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { PanelRightClose, PanelRightOpen } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChatPanel } from "@/features/chat/components/chat-panel";
import { resolveSidebar } from "@/features/chat/config/sidebar-registry";
import { useChatUiStore } from "@/features/chat/store/chat-ui-store";
import { useWorkspaceStore } from "@/store/workspace-store";

/**
 * Two-pane workspace. The chat panel fills the space on the left; the route's
 * sidebar slides in from the right whenever a workflow is active and slides out
 * when it returns to idle. The user can still collapse/expand it manually while
 * a workflow is active.
 */
export function ChatLayout() {
  const pathname = usePathname();
  const sidebar = resolveSidebar(pathname);
  const isSidebarOpen = useChatUiStore((s) => s.isSidebarOpen);
  const openSidebar = useChatUiStore((s) => s.openSidebar);
  const closeSidebar = useChatUiStore((s) => s.closeSidebar);
  const toggleSidebar = useChatUiStore((s) => s.toggleSidebar);
  const activeWorkflow = useWorkspaceStore((s) => s.activeWorkflow);

  // The sidebar follows the workflow: open when one is active, close when idle.
  useEffect(() => {
    if (activeWorkflow !== "none") openSidebar();
    else closeSidebar();
  }, [activeWorkflow, openSidebar, closeSidebar]);

  const showSidebar = Boolean(sidebar) && isSidebarOpen;
  const SidebarComponent = sidebar?.component;

  return (
    <div className="relative h-full p-3">
      {/* Toggle is only meaningful when the route actually has a sidebar. */}
      {sidebar && (
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="glass-soft animate-fade-in absolute right-5 top-5 z-10 rounded-xl text-muted-foreground transition-all hover:scale-105 hover:text-foreground hover:shadow-[0_0_18px_-4px_var(--glow)]"
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        >
          {isSidebarOpen ? (
            <PanelRightClose className="size-4" />
          ) : (
            <PanelRightOpen className="size-4" />
          )}
        </Button>
      )}

      <div className="flex h-full">
        {/* Chat panel — grows to fill as the sidebar slides out. */}
        <div className="min-w-0 flex-1">
          <div className="glass-panel h-full overflow-hidden rounded-2xl">
            <ChatPanel />
          </div>
        </div>

        {/* Sidebar — slides in/out by animating its width + offset. Kept
            mounted (when the route has one) so the exit animation can play. */}
        {SidebarComponent && (
          <div
            aria-hidden={!showSidebar}
            className={cn(
              "h-full shrink-0 overflow-hidden transition-all duration-300 ease-out",
              showSidebar
                ? "ml-3 w-[62%] translate-x-0 opacity-100"
                : "ml-0 w-0 translate-x-6 opacity-0 pointer-events-none"
            )}
          >
            <div className="glass-panel h-full w-full overflow-hidden rounded-2xl">
              <SidebarComponent />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
