import type { ReactNode } from "react";
import { ArrowUpRight, Check, ChevronRight, MessageCircle, Target } from "lucide-react";
import { Link } from "react-router-dom";

import { SidebarFooter, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { DISCORD_URL } from "@/constants/origin";
import { useQuestionProgress } from "@/hooks/user/useQuestionProgress";
import { PLAN_STYLE, USER_PLANS } from "@/layouts/app/header/UserPlanBadge";
import { SIDEBAR_BUTTON_CLASS, SIDEBAR_TEXT_CLASS } from "@/layouts/app/sidebarStyles";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { usePlansDialog } from "@/stores/plansDialog";

/** Linha do cartão do rodapé. Recolhido, sobra só o ícone de 28px, centralizado. */
const CARD_ROW_CLASS =
  "h-14 gap-3 rounded-none px-2.5 ring-inset transition-[width,height,padding,background-color] duration-200 hover:bg-primary-soft active:bg-primary-soft group-data-[collapsible=icon]:h-10! group-data-[collapsible=icon]:w-full! group-data-[collapsible=icon]:px-[5px]!";

function CardRowText({ title, detail, highlight }: { title: ReactNode; detail: string; highlight?: boolean }) {
  return (
    <span className={cn("min-w-0 flex-1", SIDEBAR_TEXT_CLASS)}>
      <span className="block truncate font-medium">{title}</span>
      <span
        className={cn(
          "block truncate text-xs",
          highlight ? "font-medium text-primary dark:text-primary-soft-foreground" : "text-muted-foreground",
        )}
      >
        {detail}
      </span>
    </span>
  );
}

const RING_LENGTH = 2 * Math.PI * 12;

/** Questões de hoje contra a meta diária. Leva ao início, onde se editam as metas. */
function TodayProgress() {
  const { progress } = useQuestionProgress();
  const { setOpenMobile } = useSidebar();

  if (!progress) return null;

  const { todayCount: count, dailyGoal: goal } = progress;
  const isDone = goal != null && count >= goal;
  const ratio = goal ? Math.min(1, count / goal) : 0;
  const title = goal != null ? `${count} de ${goal} hoje` : `${count} ${count === 1 ? "questão" : "questões"} hoje`;
  const detail = goal == null ? "Definir meta diária" : isDone ? "Meta batida!" : `Faltam ${goal - count} para a meta`;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={`${title}: ${detail.toLowerCase()}`}
        className={CARD_ROW_CLASS}
        onClick={() => setOpenMobile(false)}
        render={<Link to="/" />}
      >
        <span className="relative grid size-7 shrink-0 place-items-center">
          <svg viewBox="0 0 28 28" className="absolute inset-0 size-7! -rotate-90" fill="none" strokeWidth={3} aria-hidden>
            <circle cx={14} cy={14} r={12} className="stroke-muted" />
            {ratio > 0 && (
              <circle
                cx={14}
                cy={14}
                r={12}
                strokeLinecap="round"
                strokeDasharray={RING_LENGTH}
                strokeDashoffset={RING_LENGTH * (1 - ratio)}
                className={cn("transition-[stroke-dashoffset] duration-500", isDone ? "stroke-success" : "stroke-primary")}
              />
            )}
          </svg>
          {isDone ? <Check className="size-3.5! text-success" /> : <Target className="size-3.5! text-primary" />}
        </span>
        <CardRowText title={title} detail={detail} highlight={goal == null} />
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/** Plano atual, com atalho para o dialog de planos. */
function PlanButton() {
  const plan = useUserStore((state) => state.user?.plan_type);
  const { setOpenMobile } = useSidebar();

  if (!plan) return <Skeleton className="h-14 w-full rounded-none group-data-[collapsible=icon]:h-10" />;

  const { icon: Icon, label } = USER_PLANS[plan];
  const isFree = plan === "free";
  const action = isFree ? "Fazer upgrade" : "Ver assinatura";

  return (
    <SidebarMenuButton
      tooltip={`Plano ${label}: ${action.toLowerCase()}`}
      className={CARD_ROW_CLASS}
      onClick={() => {
        setOpenMobile(false);
        usePlansDialog.getState().openPlans(isFree ? "plans" : "overview");
      }}
    >
      <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", PLAN_STYLE[plan].dot)}>
        <Icon />
      </span>
      <CardRowText title={`Plano ${label}`} detail={action} highlight={isFree} />
      <ChevronRight className="text-muted-foreground group-data-[collapsible=icon]:opacity-0" />
    </SidebarMenuButton>
  );
}

export default function AppSidebarFooter() {
  return (
    <SidebarFooter className="px-3.5 pt-2 pb-3.5">
      <SidebarMenu>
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
      </SidebarMenu>

      <SidebarMenu className="divide-y divide-sidebar-border overflow-hidden rounded-lg border border-sidebar-border">
        <TodayProgress />
        <SidebarMenuItem>
          <PlanButton />
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
}
