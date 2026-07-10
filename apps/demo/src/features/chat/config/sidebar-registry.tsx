import type { ComponentType } from "react";

import { FrontendToolsSidebar } from "@/features/frontend-tools/components/frontend-tools-sidebar";

type SidebarEntry = {
  /** Exact match for "/", prefix match otherwise. */
  match: string;
  title: string;
  component: ComponentType;
};

/**
 * Maps a route to the sidebar that should open on the right.
 * Routes not listed here render the chat panel full-width.
 *
 * This registry is the single place that decides "which sidebar for which
 * route" — add an entry to surface a new route sidebar.
 */
const SIDEBAR_REGISTRY: SidebarEntry[] = [
  {
    match: "/examples/frontend-tool-calls",
    title: "Frontend Tool Calls",
    component: FrontendToolsSidebar,
  },
];

export function resolveSidebar(pathname: string): SidebarEntry | null {
  return (
    SIDEBAR_REGISTRY.find((entry) =>
      entry.match === "/"
        ? pathname === "/"
        : pathname.startsWith(entry.match)
    ) ?? null
  );
}
