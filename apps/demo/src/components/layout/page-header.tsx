"use client";

import { usePathname } from "next/navigation";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { NAV_GROUPS } from "@/components/layout/nav-config";

/**
 * Top bar of the app shell. Hosts the side-nav toggle, a breadcrumb derived
 * from the active route (section → page), and a package chip.
 */
export function PageHeader() {
  const pathname = usePathname();

  const match = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  let section: string | undefined;
  let title = "Lyzr Client Tools";
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => match(i.href));
    if (item) {
      section = group.label;
      title = item.title;
      break;
    }
  }

  const isExample = pathname.startsWith("/examples");

  return (
    <header className="glass-panel animate-fade-in z-20 flex h-14 shrink-0 items-center gap-3 rounded-none border-x-0 border-t-0 px-4">
      <SidebarTrigger className="-ml-1 text-muted-foreground transition-colors hover:text-foreground" />
      <div className="flex items-center gap-2.5">
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-foreground/40" />
          <span className="relative inline-flex size-2 rounded-full bg-foreground/80" />
        </span>
        <h1 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight">
          {section && (
            <>
              <span className="text-muted-foreground/60">{section}</span>
              <span className="text-muted-foreground/40">/</span>
            </>
          )}
          <span>{title}</span>
        </h1>
      </div>

      <div className="ml-auto">
        <span className="glass-soft rounded-full px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-muted-foreground">
          {isExample ? "Live session" : "lyzr-client-tools"}
        </span>
      </div>
    </header>
  );
}
