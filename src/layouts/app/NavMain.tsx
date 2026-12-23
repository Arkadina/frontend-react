import type { LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { SIDEBAR_BUTTON_CLASS, SIDEBAR_TEXT_CLASS } from "@/layouts/app/sidebarStyles";
import { cn } from "@/lib/utils";

export type NavItem = {
  title: string;
  icon: LucideIcon;
  url: string;
};

export type NavGroup = {
  label?: string;
  items: NavItem[];
};

/** "/questoes" fica ativo também em "/questoes/123"; o início só na própria página. */
function isRouteActive(pathname: string, url: string) {
  return pathname === url || (url !== "/" && pathname.startsWith(`${url}/`));
}

const ACTIVE_CLASS =
  "data-active:bg-primary data-active:text-primary-foreground data-active:shadow-sm data-active:hover:bg-primary data-active:hover:text-primary-foreground";

/** Recolhido, o nome do grupo dá lugar a um traço da mesma altura, para os itens não mudarem de posição. */
function GroupLabel({ children }: { children: string }) {
  return (
    <div className="relative mt-3 flex h-8 items-center px-[11px]">
      <h2 className={cn("text-xs font-medium text-muted-foreground", SIDEBAR_TEXT_CLASS)}>{children}</h2>
      <span
        aria-hidden
        className="absolute left-2.5 h-px w-5 bg-sidebar-border opacity-0 transition-opacity duration-200 group-data-[collapsible=icon]:opacity-100"
      />
    </div>
  );
}

export function NavMain({ groups }: { groups: NavGroup[] }) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <nav aria-label="Menu principal">
      {groups.map(({ label, items }) => (
        <div key={label ?? items[0].url}>
          {label && <GroupLabel>{label}</GroupLabel>}

          <SidebarMenu className="gap-1">
            {items.map(({ title, url, icon: Icon }) => {
              const isActive = isRouteActive(pathname, url);

              return (
                <SidebarMenuItem key={url}>
                  <SidebarMenuButton
                    tooltip={title}
                    isActive={isActive}
                    className={cn(SIDEBAR_BUTTON_CLASS, ACTIVE_CLASS)}
                    onClick={() => setOpenMobile(false)}
                    render={<Link to={url} aria-current={isActive ? "page" : undefined} />}
                  >
                    <Icon strokeWidth={1.75} />
                    <span className={SIDEBAR_TEXT_CLASS}>{title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </div>
      ))}
    </nav>
  );
}
