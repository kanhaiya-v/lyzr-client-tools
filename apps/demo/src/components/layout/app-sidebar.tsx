"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NAV_GROUPS } from "@/components/layout/nav-config";

/**
 * Collapsible primary navigation rail (far left of the app shell).
 * Collapses to icon-only; mobile uses the sheet variant automatically.
 */
export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" className="border-none">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 py-1.5">
          <div className="relative flex aspect-square size-8 items-center justify-center rounded-xl bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_6px_16px_-6px_oklch(0.145_0_0/0.4)]">
            <Sparkles className="size-4" />
            <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15" />
          </div>
          <span className="text-sm font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            Lyzr Client Tools
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group, gi) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item, i) => {
                  const isActive =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <SidebarMenuItem
                      key={item.href}
                      className="animate-fade-up"
                      style={{ animationDelay: `${100 + (gi * 3 + i) * 55}ms` }}
                    >
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.title}
                        className="group/nav relative rounded-lg transition-all duration-300 hover:bg-black/[0.04] data-[active=true]:border data-[active=true]:border-black/5 data-[active=true]:bg-white/60 data-[active=true]:text-foreground data-[active=true]:shadow-[0_2px_8px_-4px_oklch(0.145_0_0/0.18)]"
                        render={
                          <Link href={item.href}>
                            <span
                              className="absolute left-0 top-1/2 h-0 w-0.5 -translate-y-1/2 rounded-full bg-foreground transition-all duration-300 group-data-[active=true]/nav:h-5"
                              aria-hidden="true"
                            />
                            <item.icon className="transition-colors group-data-[active=true]/nav:text-foreground" />
                            <span>{item.title}</span>
                          </Link>
                        }
                      />
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
