import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  Crown,
  Leaf,
  ListChecks,
  Rocket,
  Sparkles,
  Trophy,
} from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { usePlanUsage } from "@/hooks/user/usePlanUsage";
import { usePlansDialog } from "@/stores/plansDialog";

export type PlanType = "free" | "premium" | "complete";

export const USER_PLANS = {
  free: {
    label: "Free",
    icon: Leaf,
    classNames: "border-border bg-muted/60 text-muted-foreground hover:bg-muted",
  },
  premium: {
    label: "Premium",
    icon: Crown,
    classNames: "border-primary/25 bg-primary-soft text-primary-soft-foreground hover:bg-primary/15",
  },
  complete: {
    label: "Complete",
    icon: Rocket,
    classNames: "border-primary/25 bg-primary-soft text-primary-soft-foreground hover:bg-primary/15",
  },
};

/** Cores usadas só no badge e no popover do header. */
export const PLAN_STYLE: Record<PlanType, { dot: string; text: string; bar: string }> = {
  free: { dot: "bg-muted text-muted-foreground", text: "text-foreground", bar: "bg-muted-foreground/60" },
  premium: { dot: "bg-primary text-primary-foreground", text: "text-primary", bar: "bg-primary" },
  complete: { dot: "bg-primary text-primary-foreground", text: "text-primary", bar: "bg-primary" },
};

export type PlanStatus = {
  period: { start: string | null; end: string } | null;
  usage: { used: number; monthly_limit: number; resets_at: string | null } | null;
};

const DAY = 86_400_000;
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
export const formatTokens = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`
    : n >= 1_000
      ? `${(n / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`
      : String(n);

/** Período ativo do plano atual (pagamento aprovado mais longo) + uso de IA do mês. */
export function usePlanStatus(plan: PlanType, enabled: boolean) {
  const userId = useUserStore((state) => state.user?.id);

  return useQuery({
    queryKey: ["plan-status", userId, plan],
    enabled: enabled && !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<PlanStatus> => {
      const supabase = createClient();
      const [payments, usage] = await Promise.all([
        plan === "free"
          ? Promise.resolve({
              data: [] as { plan: string; current_period_start: string | null; current_period_end: string | null }[],
            })
          : supabase
              .from("payments")
              .select("plan, current_period_start, current_period_end")
              .eq("user_id", userId!)
              .eq("status", "approved")
              .gt("current_period_end", new Date().toISOString())
              .order("current_period_end", { ascending: false }),
        supabase.rpc("ai_chat_usage_status").maybeSingle(),
      ]);

      const active = (payments.data ?? []).find(
        (p) => p.current_period_end && (plan !== "complete" || p.plan.startsWith("complete")),
      );

      return {
        period: active ? { start: active.current_period_start, end: active.current_period_end! } : null,
        usage: usage.data ?? null,
      };
    },
  });
}

/** "1 de jan." */
const formatShortDay = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });

function usageHint(used: number, limit: number | null | undefined, resetsAt: string | null | undefined) {
  if (limit == null) return "Sem limite";
  if (used < limit) return limit - used === 1 ? "Resta 1" : `Restam ${limit - used}`;
  if (resetsAt) return `Renova em ${formatShortDay(resetsAt)}`;
  // Acontece quando a pessoa volta para um plano menor.
  return used > limit ? `${used - limit} acima do limite` : "Limite atingido";
}

/** Uso de um recurso contra o limite do plano. */
export function UsageTile({
  icon: Icon,
  label,
  used = 0,
  limit,
  resetsAt,
  loading,
  bar,
}: {
  icon: typeof ListChecks;
  label: string;
  used: number | undefined;
  limit: number | null | undefined;
  /** Quando o limite renova. Sem data, ele não renova sozinho. */
  resetsAt?: string | null;
  loading: boolean;
  bar: string;
}) {
  const full = limit != null && used >= limit;
  return (
    <div className="min-w-0 rounded-xl bg-muted/50 p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className={cn("size-3.5 shrink-0", full ? "text-warning-strong" : "text-primary")} />
        <span className="truncate">{label}</span>
      </p>
      {loading ? (
        <div className="mt-2 h-[58px] animate-pulse rounded-md bg-muted" />
      ) : (
        <>
          <p className="mt-1.5 text-xl font-semibold leading-7 tabular-nums">
            {used}
            {limit != null && <span className="text-xs font-normal text-muted-foreground"> de {limit}</span>}
          </p>
          <div className={cn("mt-1.5 h-1.5 overflow-hidden rounded-full", limit != null && "bg-border")}>
            {limit != null && (
              <div
                className={cn("h-full rounded-full", full ? "bg-warning" : bar)}
                style={{ width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%` }}
              />
            )}
          </div>
          <p className={cn("mt-1.5 truncate text-xs", full ? "text-warning-strong" : "text-muted-foreground")}>
            {usageHint(used, limit, resetsAt)}
          </p>
        </>
      )}
    </div>
  );
}

export default function UserPlanBadge({
  plan,
  className,
  size = "md",
}: {
  plan: PlanType;
  className?: string;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const { icon: Icon, label } = USER_PLANS[plan];
  const style = PLAN_STYLE[plan];
  const { data, isLoading } = usePlanStatus(plan, open);
  const { usage: planUsage, isLoading: planUsageLoading } = usePlanUsage(open);

  const period = data?.period ?? null;
  const usage = data?.usage ?? null;
  const daysLeft = period ? Math.max(0, Math.ceil((new Date(period.end).getTime() - Date.now()) / DAY)) : null;
  const periodProgress =
    period?.start != null
      ? Math.min(
          100,
          Math.max(
            0,
            ((Date.now() - new Date(period.start).getTime()) /
              (new Date(period.end).getTime() - new Date(period.start).getTime())) *
              100,
          ),
        )
      : null;
  const usagePercent = usage?.monthly_limit ? Math.min(100, (usage.used / usage.monthly_limit) * 100) : 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-border/70 bg-background pl-1 pr-2.5 font-semibold text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              size === "sm" ? "h-8 text-xs" : "h-9 text-sm",
              open && "bg-muted/60",
              className,
            )}
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-full",
                style.dot,
                size === "sm" ? "size-6" : "size-7",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            {label}
            <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
          </button>
        }
      />

      <PopoverContent align="end" sideOffset={8} className="w-80 rounded-xl p-0">
        {/* Plano */}
        <div className="flex items-center gap-3 p-4">
          <span className={cn("flex size-10 items-center justify-center rounded-xl", style.dot)}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Seu plano</p>
            <p className={cn("text-lg font-semibold leading-tight", style.text)}>{label}</p>
          </div>
          {plan !== "free" && (
            <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">Ativo</span>
          )}
        </div>

        <div className="space-y-4 border-t border-border/60 p-4 text-sm">
          {/* Validade */}
          {plan !== "free" && (
            <div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <CalendarClock className="size-3.5" />
                  Validade
                </span>
                {isLoading ? (
                  <span className="h-4 w-24 animate-pulse rounded bg-muted" />
                ) : period ? (
                  <span className="font-semibold">{formatDate(period.end)}</span>
                ) : (
                  <span className="font-semibold">Sem vencimento</span>
                )}
              </div>
              {period && daysLeft !== null && (
                <>
                  {periodProgress !== null && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${periodProgress}%` }} />
                    </div>
                  )}
                  <p className={cn("mt-1.5 text-xs", daysLeft <= 5 ? "text-warning-strong" : "text-muted-foreground")}>
                    {daysLeft === 0
                      ? "Expira hoje"
                      : `${daysLeft === 1 ? "Falta 1 dia" : `Faltam ${daysLeft} dias`} para expirar`}
                  </p>
                </>
              )}
              {!isLoading && !period && (
                <p className="mt-1.5 text-xs text-muted-foreground">Plano liberado pela equipe.</p>
              )}
            </div>
          )}

          {/* Listas e simulados */}
          <div className="grid grid-cols-2 gap-2">
            <UsageTile
              icon={ListChecks}
              label="Listas"
              used={planUsage?.listsCount}
              limit={planUsage?.maxLists}
              loading={planUsageLoading}
              bar={style.bar}
            />
            <UsageTile
              icon={Trophy}
              label="Simulados/mês"
              used={planUsage?.examsThisMonth}
              limit={planUsage?.monthlyExams}
              resetsAt={planUsage?.examsResetAt}
              loading={planUsageLoading}
              bar={style.bar}
            />
          </div>

          {/* IA */}
          <div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Sparkles className="size-3.5" />
                Tokens de IA no mês
              </span>
              {isLoading ? (
                <span className="h-4 w-20 animate-pulse rounded bg-muted" />
              ) : usage && usage.monthly_limit > 0 ? (
                <span className="font-semibold tabular-nums">
                  {formatTokens(usage.used)}
                  <span className="font-normal text-muted-foreground"> / {formatTokens(usage.monthly_limit)}</span>
                </span>
              ) : (
                <span className="font-semibold">—</span>
              )}
            </div>
            {usage && usage.monthly_limit > 0 ? (
              <>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", usagePercent >= 90 ? "bg-warning" : style.bar)}
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {Math.round(usagePercent)}% usado
                  {usage.resets_at ? ` · renova em ${formatDate(usage.resets_at)}` : ""}
                </p>
              </>
            ) : (
              !isLoading && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  A IA está disponível nos planos Premium e Complete.
                </p>
              )
            )}
          </div>
        </div>

        <div className="border-t border-border/60 p-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              usePlansDialog.getState().openPlans(plan === "free" ? "plans" : "overview");
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
          >
            {plan === "complete"
              ? "Gerenciar assinatura"
              : plan === "premium"
                ? "Ver planos e renovar"
                : "Fazer upgrade"}
            <ArrowRight className="size-4 text-muted-foreground" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
