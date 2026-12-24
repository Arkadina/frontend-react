import type { LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { SIDEBAR_BUTTON_CLASS, SIDEBAR_TEXT_CLASS } from "@/layouts/app/sidebarStyles";
import { cn } from "@/lib/utils";

/** Um item leva a uma página (`url`) ou executa uma ação (`onClick`, ex.: abrir o dialog de planos). */
export type NavItem = {
  title: string;
  icon: LucideIcon;
  /** Contador ao lado do nome; com 0 não aparece. Recolhido, vira um ponto no ícone. */
  badge?: { count: number; label: string };
} & (
  | { url: string; onClick?: never }
  | { url?: never; onClick: () => void }
);

/** "/questoes" fica ativo também em "/questoes/123"; o início só na própria página. */
function isRouteActive(pathname: string, url: string) {
  return pathname === url || (url !== "/" && pathname.startsWith(`${url}/`));
}

const ACTIVE_CLASS =
  "data-active:bg-primary/15 data-active:font-semibold data-active:text-primary-soft-foreground data-active:hover:bg-primary/15 data-active:hover:text-primary-soft-foreground dark:data-active:bg-primary/30 dark:data-active:hover:bg-primary/30";

/** Os grupos se separam só por um respiro, sem título nem traço. */
export function NavMain({ groups }: { groups: NavItem[][] }) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <nav aria-label="Menu principal" className="flex flex-col gap-4">
      {groups.map((items) => (
        <SidebarMenu key={items[0].title} className="gap-1.5">
          {items.map(({ title, url, icon: Icon, badge, onClick }) => {
            const isActive = url !== undefined && isRouteActive(pathname, url);

            return (
              <SidebarMenuItem key={title}>
                <SidebarMenuButton
                  tooltip={badge?.count ? `${title}: ${badge.count} ${badge.label}` : title}
                  isActive={isActive}
                  className={cn("relative", SIDEBAR_BUTTON_CLASS, ACTIVE_CLASS)}
                  onClick={() => {
                    setOpenMobile(false);
                    onClick?.();
                  }}
                  render={
                    url !== undefined ? <Link to={url} aria-current={isActive ? "page" : undefined} /> : undefined
                  }
                >
                  <Icon strokeWidth={1.75} />
                  <span className={cn("min-w-0 flex-1 truncate", SIDEBAR_TEXT_CLASS)}>{title}</span>
                  {!!badge?.count && <NavBadge {...badge} isActive={isActive} />}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      ))}
    </nav>
  );
}

function NavBadge({ count, label, isActive }: { count: number; label: string; isActive: boolean }) {
  return (
    <>
      <span
        className={cn(
          "min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-semibold tabular-nums",
          isActive ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary-soft-foreground",
          SIDEBAR_TEXT_CLASS,
        )}
      >
        {count}
        <span className="sr-only"> {label}</span>
      </span>
      <span
        aria-hidden
        className="absolute top-1.5 left-7 size-2 rounded-full bg-primary opacity-0 ring-2 ring-sidebar transition-opacity duration-200 group-data-[collapsible=icon]:opacity-100"
      />
    </>
  );
}
