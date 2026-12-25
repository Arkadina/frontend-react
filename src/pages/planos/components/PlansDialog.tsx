import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  CreditCard,
  Gauge,
  ListChecks,
  QrCode,
  Receipt,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { usePlanUsage } from "@/hooks/user/usePlanUsage";
import { useQuestionProgress } from "@/hooks/user/useQuestionProgress";
import { usePlansDialog, type PlansTab } from "@/stores/plansDialog";
import {
  PLAN_STYLE,
  USER_PLANS,
  UsageTile,
  formatDate,
  formatTokens,
  usePlanStatus,
  type PlanStatus,
} from "@/layouts/app/header/UserPlanBadge";

import CheckoutDialog from "@/pages/planos/components/CheckoutDialog";
import {
  BILLING_OPTIONS,
  FEATURE_ROWS,
  PLAN_TAGLINE,
  planKeyOf,
  plans,
  type BillingType,
  type PaidPlan,
  type PlanKey,
} from "@/pages/planos/components/pricing";

const TABS: { value: PlansTab; label: string; icon: LucideIcon }[] = [
  { value: "overview", label: "Meu plano", icon: Gauge },
  { value: "purchases", label: "Compras", icon: Receipt },
  { value: "plans", label: "Planos", icon: Sparkles },
];

const DAY = 86_400_000;

/** Dialog global de planos: montado uma vez no layout e aberto por `usePlansDialog().openPlans()`. */
export default function PlansDialog() {
  const { open, tab, setOpen, setTab } = usePlansDialog();
  const user = useUserStore((state) => state.user);
  const planKey = planKeyOf(user?.plan_type);
  const [checkout, setCheckout] = useState<{ plan: PaidPlan; billing: BillingType } | null>(null);

  const startCheckout = (plan: PaidPlan, billing: BillingType) => {
    setOpen(false);
    setCheckout({ plan, billing });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex h-[min(92dvh,700px)] w-[calc(100%-1rem)] max-w-none flex-col gap-0 overflow-hidden rounded-xl [--dialog-p:0px] sm:max-w-5xl md:flex-row [&>[data-slot=dialog-close]]:hidden">
          {/* Navegação (desktop) */}
          <aside className="hidden w-[232px] shrink-0 flex-col border-r border-border bg-sidebar px-4 pb-4 pt-7 md:flex">
            {/* Mesma altura e tamanho do título do conteúdo, para as duas colunas começarem juntas. */}
            <div className="mb-5 px-[11px]">
              <DialogTitle className="text-lg font-semibold leading-7 tracking-tight">Assinatura</DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">Plano e pagamentos</DialogDescription>
            </div>
            <nav aria-label="Assinatura" className="space-y-1.5">
              {TABS.map(({ value, label, icon: Icon }) => {
                const active = tab === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => setTab(value)}
                    className={cn(
                      "flex h-10 w-full items-center gap-3 rounded-lg px-[11px] text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary/15 font-semibold text-primary-soft-foreground dark:bg-primary/30"
                        : "font-medium text-sidebar-foreground/80 hover:bg-primary-soft hover:text-primary-soft-foreground",
                    )}
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
                    {label}
                  </button>
                );
              })}
            </nav>
            <CurrentPlanChip planKey={planKey} className="mt-auto" />
          </aside>

          {/* Navegação (mobile) */}
          <div className="flex items-center gap-1 border-b border-border/60 p-2 md:hidden">
            {TABS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={cn(
                  "flex-1 rounded-lg px-2 py-2 text-xs font-medium transition-colors",
                  tab === item.value ? "bg-primary-soft text-primary-soft-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
            <CloseButton onClick={() => setOpen(false)} />
          </div>

          {/* Conteúdo */}
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div className="absolute right-3 top-3 hidden md:block">
              <CloseButton onClick={() => setOpen(false)} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
              {tab === "overview" && <OverviewTab planKey={planKey} onSeePlans={() => setTab("plans")} />}
              {tab === "purchases" && <PurchasesTab onSeePlans={() => setTab("plans")} />}
              {tab === "plans" && <PlansTabContent planKey={planKey} onChoose={startCheckout} />}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {checkout && (
        <CheckoutDialog
          open={!!checkout}
          onOpenChange={(value) => !value && setCheckout(null)}
          plan={checkout.plan}
          billing={checkout.billing}
        />
      )}
    </>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fechar"
      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <X className="size-4" />
    </button>
  );
}

function CurrentPlanChip({ planKey, className }: { planKey: PlanKey; className?: string }) {
  const { icon: Icon, label } = USER_PLANS[planKey];
  return (
    <div className={cn("flex items-center gap-3 border-t border-border px-[11px] pt-4", className)}>
      <span className={cn("flex size-9 items-center justify-center rounded-lg", PLAN_STYLE[planKey].dot)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">Plano atual</p>
        <p className={cn("text-sm font-semibold", PLAN_STYLE[planKey].text)}>{label}</p>
      </div>
    </div>
  );
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-5 pr-10">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

// ---------------------------------------------------------------- Meu plano

function OverviewTab({ planKey, onSeePlans }: { planKey: PlanKey; onSeePlans: () => void }) {
  const { icon: Icon, label } = USER_PLANS[planKey];
  const style = PLAN_STYLE[planKey];
  const { data: status, isLoading } = usePlanStatus(planKey, true);
  const { usage, isLoading: usageLoading } = usePlanUsage(true);
  const { progress, isLoading: progressLoading } = useQuestionProgress();

  const period = status?.period ?? null;
  const ai = status?.usage ?? null;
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
  const included = FEATURE_ROWS.filter((row) => row[planKey] !== false);

  return (
    <div>
      <SectionTitle title="Meu plano" description="O que você tem hoje e quanto já usou." />

      {/* Plano */}
      <div className="rounded-xl border border-border/60 p-5">
        <div className="flex flex-wrap items-center gap-4">
          <span className={cn("flex size-12 items-center justify-center rounded-xl", style.dot)}>
            <Icon className="size-6" />
          </span>
          <div className="min-w-40 flex-1">
            <div className="flex items-center gap-2">
              <p className={cn("text-2xl font-semibold leading-tight", style.text)}>{label}</p>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold",
                  planKey === "free" ? "bg-muted text-muted-foreground" : "bg-success/10 text-success",
                )}
              >
                {planKey === "free" ? "Grátis" : "Ativo"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{PLAN_TAGLINE[planKey]}</p>
          </div>
          <button
            type="button"
            onClick={onSeePlans}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {planKey === "free" ? "Fazer upgrade" : planKey === "premium" ? "Renovar ou mudar" : "Renovar"}
            <ArrowRight className="size-4" />
          </button>
        </div>

        {planKey !== "free" && (
          <div className="mt-5 border-t border-border/60 pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarClock className="size-4" />
                Validade
              </span>
              {isLoading ? (
                <span className="h-4 w-28 animate-pulse rounded bg-muted" />
              ) : (
                <span className="font-semibold">{period ? formatDate(period.end) : "Sem vencimento"}</span>
              )}
            </div>
            {period && periodProgress !== null && (
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className={cn("h-full rounded-full", style.bar)} style={{ width: `${periodProgress}%` }} />
              </div>
            )}
            {!isLoading && (
              <p
                className={cn(
                  "mt-1.5 text-xs",
                  daysLeft !== null && daysLeft <= 5 ? "text-warning-strong" : "text-muted-foreground",
                )}
              >
                {daysLeft === null
                  ? "Plano liberado pela equipe."
                  : daysLeft === 0
                    ? "Expira hoje. Renove para não perder o acesso."
                    : `${daysLeft === 1 ? "Falta 1 dia" : `Faltam ${daysLeft} dias`} · começou em ${period?.start ? formatDate(period.start) : "—"}`}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Uso */}
      <p className="mb-2.5 mt-6 text-xs font-semibold text-muted-foreground">Uso</p>
      <AiTokensCard planKey={planKey} usage={ai} loading={isLoading} />
      <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
        <UsageTile
          icon={CheckCircle2}
          label="Questões hoje"
          used={progress?.dailyLimit != null ? progress.limitUsed : progress?.todayCount}
          limit={progress?.dailyLimit}
          loading={progressLoading}
          bar={style.bar}
        />
        <UsageTile
          icon={ListChecks}
          label="Listas"
          used={usage?.listsCount}
          limit={usage?.maxLists}
          loading={usageLoading}
          bar={style.bar}
        />
        <UsageTile
          icon={Trophy}
          label="Simulados no mês"
          used={usage?.examsThisMonth}
          limit={usage?.monthlyExams}
          resetsAt={usage?.examsResetAt}
          loading={usageLoading}
          bar={style.bar}
        />
      </div>

      {/* Inclui */}
      <p className="mb-2.5 mt-6 text-xs font-semibold text-muted-foreground">Seu plano inclui</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {included.map((row) => (
          <li key={row.label} className="flex items-center gap-2 text-sm">
            <Check className="size-4 shrink-0 text-success" />
            <span>
              {row.label}
              {typeof row[planKey] === "string" && <span className="text-muted-foreground"> · {row[planKey]}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "1 milhão" por extenso; o resto usa a forma curta ("41,8 mil"). */
const formatTokenTotal = (n: number) => (n === 1_000_000 ? "1 milhão" : formatTokens(n));

/** Saldo de tokens de IA do mês: quanto resta, quanto já foi e quando renova. */
function AiTokensCard({
  planKey,
  usage,
  loading,
}: {
  planKey: PlanKey;
  usage: PlanStatus["usage"];
  loading: boolean;
}) {
  if (loading) return <div className="h-[126px] animate-pulse rounded-xl bg-muted/60" />;

  if (!usage || usage.monthly_limit <= 0) {
    return (
      <div className="rounded-xl border border-border/60 p-4">
        <p className="text-sm font-semibold">Tokens de IA neste mês</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {planKey === "free"
            ? "A IA está disponível nos planos Premium e Complete."
            : "Não foi possível carregar o uso de IA."}
        </p>
      </div>
    );
  }

  const { used, monthly_limit: total, resets_at: resetsAt } = usage;
  const percent = Math.min(100, (used / total) * 100);
  const percentLabel = percent > 0 && percent < 1 ? "menos de 1%" : `${Math.floor(percent)}%`;
  const low = percent >= 90;
  const days = resetsAt ? Math.max(0, Math.ceil((new Date(resetsAt).getTime() - Date.now()) / DAY)) : null;

  return (
    <div className="rounded-xl border border-border/60 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-semibold">Tokens de IA neste mês</p>
        {resetsAt && (
          <p className="text-xs text-muted-foreground">
            Renovam em {new Date(resetsAt).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })},{" "}
            {days === 0 ? "hoje" : `daqui a ${days} ${days === 1 ? "dia" : "dias"}`}
          </p>
        )}
      </div>
      <p className="mt-2 flex items-baseline gap-2">
        <span className={cn("text-2xl font-bold tabular-nums tracking-tight", low && "text-warning-strong")}>
          {formatTokenTotal(Math.max(0, total - used))}
        </span>
        <span className="text-sm text-muted-foreground">disponíveis</span>
      </p>
      <div
        role="progressbar"
        aria-label="Tokens de IA usados"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.floor(percent)}
        className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", low ? "bg-warning" : PLAN_STYLE[planKey].bar)}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between gap-4 text-xs tabular-nums text-muted-foreground">
        <span>
          {formatTokens(used)} usados ({percentLabel})
        </span>
        <span>Total: {formatTokenTotal(total)}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Compras

type Payment = {
  id: string;
  plan: string;
  amount: number | string;
  payment_method: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
  expires_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
};

const BILLING_LABEL: Record<string, string> = { monthly: "Mensal", semiannual: "Semestral", yearly: "Anual" };
const METHOD_LABEL: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de crédito",
  debit_card: "Cartão de débito",
  boleto: "Boleto",
  account_money: "Saldo Mercado Pago",
};

type StatusView = { label: string; icon: LucideIcon; className: string };

function paymentStatus(payment: Payment): StatusView {
  const status = payment.status?.toLowerCase();
  if (status === "approved") return { label: "Aprovado", icon: CheckCircle2, className: "bg-success/10 text-success" };
  if (status === "pending" || status === "in_process") {
    const expired = payment.expires_at && new Date(payment.expires_at).getTime() < Date.now();
    return expired
      ? { label: "Expirado", icon: XCircle, className: "bg-muted text-muted-foreground" }
      : { label: "Aguardando", icon: Clock3, className: "bg-warning/10 text-warning-strong" };
  }
  if (status === "refunded" || status === "charged_back")
    return {
      label: status === "refunded" ? "Reembolsado" : "Contestado",
      icon: RotateCcw,
      className: "bg-muted text-muted-foreground",
    };
  return {
    label: status === "cancelled" ? "Cancelado" : "Recusado",
    icon: XCircle,
    className: "bg-destructive/10 text-destructive",
  };
}

const formatMoney = (value: number | string) =>
  Number(value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function usePayments(enabled: boolean) {
  const userId = useUserStore((state) => state.user?.id);
  return useQuery({
    queryKey: ["plan-payments", userId],
    enabled: enabled && !!userId,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("payments")
        .select(
          "id, plan, amount, payment_method, status, paid_at, created_at, expires_at, current_period_start, current_period_end",
        )
        .eq("user_id", userId!)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as Payment[];
    },
  });
}

function PurchasesTab({ onSeePlans }: { onSeePlans: () => void }) {
  const { data, isLoading, isError } = usePayments(true);
  const payments = data ?? [];
  const approved = payments.filter((p) => p.status?.toLowerCase() === "approved");
  const totalSpent = approved.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  return (
    <div>
      <SectionTitle title="Últimas compras" description="Seus pagamentos e o período que cada um liberou." />

      {isLoading ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[76px] animate-pulse rounded-xl bg-muted/60" />
          ))}
        </div>
      ) : isError ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Não foi possível carregar suas compras. Tente de novo em instantes.
        </p>
      ) : !payments.length ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-border/80 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Receipt className="size-5" />
          </span>
          <p className="mt-3 text-sm font-medium">Nenhuma compra ainda</p>
          <p className="mt-1 text-xs text-muted-foreground">Quando você assinar um plano, o pagamento aparece aqui.</p>
          <button
            type="button"
            onClick={onSeePlans}
            className="mt-4 text-xs font-semibold text-primary hover:underline"
          >
            Ver planos
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Compras aprovadas</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{approved.length}</p>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Total investido</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{formatMoney(totalSpent)}</p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {payments.map((payment) => (
              <PaymentRow key={payment.id} payment={payment} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function PaymentRow({ payment }: { payment: Payment }) {
  const [planPart, billingPart] = payment.plan.split("_");
  const planKey = planKeyOf(planPart);
  const { icon: Icon, label } = USER_PLANS[planKey];
  const status = paymentStatus(payment);
  const StatusIcon = status.icon;
  const MethodIcon = payment.payment_method === "pix" ? QrCode : CreditCard;
  const isApproved = payment.status?.toLowerCase() === "approved";

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 p-3.5 sm:flex-nowrap">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", PLAN_STYLE[planKey].dot)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {label}
          {billingPart && (
            <span className="font-normal text-muted-foreground"> · {BILLING_LABEL[billingPart] ?? billingPart}</span>
          )}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          <span>{formatDate(payment.paid_at ?? payment.created_at)}</span>
          <span className="flex items-center gap-1">
            <MethodIcon className="size-3" />
            {METHOD_LABEL[payment.payment_method ?? ""] ?? "Não informado"}
          </span>
          {isApproved && payment.current_period_start && payment.current_period_end && (
            <span>
              Acesso: {formatDate(payment.current_period_start)} → {formatDate(payment.current_period_end)}
            </span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
        <span className="text-sm font-semibold tabular-nums">{formatMoney(payment.amount)}</span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
            status.className,
          )}
        >
          <StatusIcon className="size-3" />
          {status.label}
        </span>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------- Planos

function PlansTabContent({
  planKey,
  onChoose,
}: {
  planKey: PlanKey;
  onChoose: (plan: PaidPlan, billing: BillingType) => void;
}) {
  const [billing, setBilling] = useState<BillingType>("yearly");

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 pr-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Escolha seu plano</h2>
          <p className="text-sm text-muted-foreground">Pagamento único via Pix, sem renovação automática.</p>
        </div>
        <div className="flex w-fit rounded-xl bg-muted p-1" role="tablist" aria-label="Período de cobrança">
          {BILLING_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={billing === option.value}
              onClick={() => setBilling(option.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                billing === option.value
                  ? "bg-background text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
              {option.discount && (
                <span className="rounded-full bg-success/10 px-1.5 text-xs font-semibold text-success">
                  -{option.discount}%
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {(["free", "premium", "complete"] as const).map((key) => (
          <PlanOption
            key={key}
            plan={key}
            billing={billing}
            current={planKey === key}
            onChoose={key === "free" ? undefined : () => onChoose(key, billing)}
          />
        ))}
      </div>
    </div>
  );
}

function PlanOption({
  plan,
  billing,
  current,
  onChoose,
}: {
  plan: PlanKey;
  billing: BillingType;
  current: boolean;
  onChoose?: () => void;
}) {
  const { icon: Icon, label } = USER_PLANS[plan];
  const style = PLAN_STYLE[plan];
  const featured = plan === "complete";
  const price = plan === "free" ? null : plans[billing][plan];
  const fullPrice = price && "full_price" in price ? price.full_price : null;

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-xl border p-5",
        featured ? "border-primary/40 ring-1 ring-primary/30" : "border-border/60",
        current && "bg-muted/30",
      )}
    >
      {featured && !current && (
        <span className="absolute -top-2.5 left-5 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
          Mais completo
        </span>
      )}
      {current && (
        <span className="absolute -top-2.5 left-5 rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
          Seu plano
        </span>
      )}

      <div className="flex items-center gap-2.5">
        <span className={cn("flex size-9 items-center justify-center rounded-xl", style.dot)}>
          <Icon className="size-4" />
        </span>
        <div>
          <p className={cn("font-semibold", style.text)}>{label}</p>
          <p className="text-xs text-muted-foreground">{PLAN_TAGLINE[plan]}</p>
        </div>
      </div>

      <div className="mt-4">
        <p className="text-3xl font-semibold tracking-tight tabular-nums">
          {price ? price.price : "R$ 0"}
          <span className="ml-1 text-sm font-normal text-muted-foreground">{price ? price.period : "para sempre"}</span>
        </p>
        <p className="mt-0.5 h-4 text-xs text-muted-foreground">
          {fullPrice ? `${fullPrice} à vista` : price ? "Cobrado mensalmente" : ""}
        </p>
      </div>

      <ul className="mt-4 flex-1 space-y-2">
        {FEATURE_ROWS.map((row) => {
          const value = row[plan];
          return (
            <li
              key={row.label}
              className={cn("flex items-start gap-2 text-[13px]", value === false && "text-muted-foreground/60")}
            >
              {value === false ? (
                <X className="mt-0.5 size-3.5 shrink-0" />
              ) : (
                <Check className={cn("mt-0.5 size-3.5 shrink-0", featured ? "text-primary" : "text-success")} />
              )}
              <span>
                {row.label}
                {typeof value === "string" && <span className="font-medium"> · {value}</span>}
              </span>
            </li>
          );
        })}
      </ul>

      {onChoose ? (
        <button
          type="button"
          onClick={onChoose}
          className={cn(
            "mt-5 h-10 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90",
            featured
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-background text-foreground hover:bg-muted",
          )}
        >
          {current ? "Renovar" : "Assinar"} {label}
        </button>
      ) : (
        <div className="mt-5 flex h-10 items-center justify-center rounded-xl border border-border/60 text-sm text-muted-foreground">
          {current ? "Você está neste plano" : "Grátis"}
        </div>
      )}
    </div>
  );
}
