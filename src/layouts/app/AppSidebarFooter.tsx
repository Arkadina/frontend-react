import { ArrowUpRight, ChevronRight, MessageCircle } from "lucide-react";

import { SidebarFooter, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { DISCORD_URL } from "@/constants/origin";
import { PLAN_STYLE, USER_PLANS } from "@/layouts/app/header/UserPlanBadge";
import { SIDEBAR_BUTTON_CLASS, SIDEBAR_TEXT_CLASS } from "@/layouts/app/sidebarStyles";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { usePlansDialog } from "@/stores/plansDialog";

/** Plano atual, com atalho para o dialog de planos. */
function PlanButton() {
  const plan = useUserStore((state) => state.user?.plan_type);
  const { setOpenMobile } = useSidebar();

  if (!plan) return <Skeleton className="h-14 w-full rounded-lg group-data-[collapsible=icon]:h-10" />;

  const { icon: Icon, label } = USER_PLANS[plan];
  const isFree = plan === "free";
  const action = isFree ? "Fazer upgrade" : "Ver assinatura";

  return (
    <SidebarMenuButton
      tooltip={`Plano ${label}: ${action.toLowerCase()}`}
      className="h-14 gap-3 rounded-lg border border-sidebar-border bg-background px-2.5 transition-[width,height,padding,background-color] duration-200 group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:px-[5px]!"
      onClick={() => {
        setOpenMobile(false);
        usePlansDialog.getState().openPlans(isFree ? "plans" : "overview");
      }}
    >
      <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", PLAN_STYLE[plan].dot)}>
        <Icon />
      </span>
      <span className={cn("min-w-0 flex-1", SIDEBAR_TEXT_CLASS)}>
        <span className="block truncate font-medium">Plano {label}</span>
        <span
          className={cn(
            "block truncate text-xs",
            isFree ? "font-medium text-primary dark:text-primary-soft-foreground" : "text-muted-foreground",
          )}
        >
          {action}
        </span>
      </span>
      <ChevronRight className="text-muted-foreground group-data-[collapsible=icon]:opacity-0" />
    </SidebarMenuButton>
  );
}

export default function AppSidebarFooter() {
  return (
    <SidebarFooter className="p-3">
      <SidebarMenu className="gap-2">
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip="Falar com o suporte"
            className={SIDEBAR_BUTTON_CLASS}
            render={<a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" />}
          >
            <MessageCircle strokeWidth={1.75} />
            <span className={cn("flex-1", SIDEBAR_TEXT_CLASS)}>Falar com o suporte</span>
            <ArrowUpRight className="size-4! group-data-[collapsible=icon]:opacity-0" />
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <PlanButton />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}
