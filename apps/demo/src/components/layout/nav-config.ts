import {
  BookOpen,
  Boxes,
  Compass,
  Database,
  GitPullRequestArrow,
  Hand,
  ListFilter,
  PlugZap,
  Rocket,
  ScrollText,
  Share2,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

/**
 * Single source of truth for the app's primary navigation, grouped into
 * sections. Rendered by the collapsible side navigation in PageLayout.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Get Started",
    items: [
      { title: "Overview", href: "/", icon: Compass },
      { title: "Installation", href: "/docs/getting-started", icon: Rocket },
      { title: "Provider", href: "/docs/provider", icon: PlugZap },
    ],
  },
  {
    label: "Client Tools",
    items: [
      { title: "Tool Registry", href: "/docs/tool-registry", icon: Boxes },
      {
        title: "Registering Tools",
        href: "/docs/registering-tools",
        icon: Wrench,
      },
      { title: "List Tool", href: "/docs/list-tool", icon: ListFilter },
      { title: "Tool Payloads", href: "/docs/tool-payloads", icon: ScrollText },
      {
        title: "Executing Calls",
        href: "/docs/executing-tool-calls",
        icon: BookOpen,
      },
      { title: "Human-in-the-Loop", href: "/docs/human-in-the-loop", icon: Hand },
    ],
  },
  {
    label: "Shared State",
    items: [
      { title: "Shared State", href: "/docs/shared-state", icon: Share2 },
      {
        title: "App-State Conflicts",
        href: "/docs/state-conflicts",
        icon: GitPullRequestArrow,
      },
    ],
  },
  {
    label: "Examples",
    items: [
      {
        title: "Frontend Tool Calls",
        href: "/examples/frontend-tool-calls",
        icon: Wrench,
      },
      {
        title: "Data Query",
        href: "/examples/data-query",
        icon: Database,
      },
    ],
  },
];

/** Flat list of every nav item (useful for active-route lookups). */
export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
