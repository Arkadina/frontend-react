import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Flame,
  ListChecks,
  Minus,
  Target,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import PageHeader from "@/components/shared/PageHeader";
import SegmentedControl from "@/components/shared/SegmentedControl";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useUserStore } from "@/providers/UserStoreProvider";
import { useUserActivity } from "@/hooks/user/useUserActivity";
import { createClient } from "@/utils/supabase/client";

import ImprovementSection from "@/pages/estatisticas/components/ImprovementSection";
import { AccuracyChart, VolumeChart, type TrendPoint } from "@/pages/estatisticas/components/PerformanceTrendChart";

// ---------------------------------------------------------------- período

type Period = "7d" | "30d" | "3m" | "year";
type Bucket = "day" | "week" | "month";

const PERIODS: { value: Period; label: string; caption: string }[] = [
  { value: "7d", label: "7 dias", caption: "nos últimos 7 dias" },
  { value: "30d", label: "30 dias", caption: "nos últimos 30 dias" },
  { value: "3m", label: "3 meses", caption: "nos últimos 3 meses" },
  { value: "year", label: "Este ano", caption: "neste ano" },
];

function periodRange(period: Period) {
  const now = new Date();
  const today = startOfDay(now);
  const from =
    period === "7d"
      ? subDays(today, 6)
      : period === "30d"
        ? subDays(today, 29)
        : period === "3m"
          ? subDays(today, 89)
          : startOfYear(today);
  const bucket: Bucket = period === "3m" ? "week" : period === "year" ? "month" : "day";
  // Período anterior do mesmo tamanho, para a comparação.
  const length = now.getTime() - from.getTime();
  return { from, to: now, prevFrom: new Date(from.getTime() - length), prevTo: from, bucket };
}

// ---------------------------------------------------------------- tipos e helpers

type Totals = { total: number; correct: number; incorrect: number; accuracy: number };
type OverTimeRow = { label: string; correct_questions: number | string; incorrect_questions: number | string };

const n = (v: number | string | null | undefined) => Number(v ?? 0);

function toTotals(
  row?: {
    total_questions?: number | string;
    correct_questions?: number | string;
    incorrect_questions?: number | string;
  } | null,
): Totals {
  const correct = n(row?.correct_questions);
  const incorrect = n(row?.incorrect_questions);
  const total = correct + incorrect;
  return { total, correct, incorrect, accuracy: total ? (correct / total) * 100 : 0 };
}

/** Preenche os dias/semanas/meses sem atividade com zero, para o gráfico não "pular". */
function buildTrend(rows: OverTimeRow[], from: Date, to: Date, bucket: Bucket): TrendPoint[] {
  const byDay = new Map<string, { correct: number; incorrect: number }>();
  for (const row of rows) {
    const key = row.label.length === 7 ? `${row.label}-01` : row.label.slice(0, 10);
    const date = new Date(`${key}T12:00:00`);
    const bucketKey =
      bucket === "day"
        ? format(date, "yyyy-MM-dd")
        : bucket === "week"
          ? format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd")
          : format(startOfMonth(date), "yyyy-MM");
    const entry = byDay.get(bucketKey) ?? { correct: 0, incorrect: 0 };
    entry.correct += n(row.correct_questions);
    entry.incorrect += n(row.incorrect_questions);
    byDay.set(bucketKey, entry);
  }

  const points: TrendPoint[] = [];
  let cursor =
    bucket === "day"
      ? startOfDay(from)
      : bucket === "week"
        ? startOfWeek(from, { weekStartsOn: 1 })
        : startOfMonth(from);
  while (cursor <= to) {
    const key = bucket === "month" ? format(cursor, "yyyy-MM") : format(cursor, "yyyy-MM-dd");
    const value = byDay.get(key) ?? { correct: 0, incorrect: 0 };
    const total = value.correct + value.incorrect;
    points.push({
      label: bucket === "month" ? format(cursor, "MMM", { locale: ptBR }) : format(cursor, "dd/MM", { locale: ptBR }),
      fullLabel:
        bucket === "month"
          ? format(cursor, "MMMM 'de' yyyy", { locale: ptBR })
          : bucket === "week"
            ? `Semana de ${format(cursor, "d 'de' MMMM", { locale: ptBR })}`
            : format(cursor, "EEEE, d 'de' MMMM", { locale: ptBR }),
      correct: value.correct,
      incorrect: value.incorrect,
      accuracy: total ? (value.correct / total) * 100 : null,
    });
    cursor = bucket === "day" ? addDays(cursor, 1) : bucket === "week" ? addDays(cursor, 7) : addMonths(cursor, 1);
  }
  return points;
}

const accuracyText = (v: number) => (v >= 70 ? "text-success" : v >= 40 ? "text-warning-strong" : "text-destructive");

// ---------------------------------------------------------------- dados

function useStatistics(period: Period) {
  const userId = useUserStore((state) => state.user?.id);
  return useQuery({
    queryKey: ["statistics-page", userId, period],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const supabase = createClient();
      const { from, to, prevFrom, prevTo, bucket } = periodRange(period);
      const range = { p_from: from.toISOString(), p_to: to.toISOString() };
      const rpcGranularity = bucket === "month" ? "year" : "day";

      const [current, previous, overTime] = await Promise.all([
        supabase.rpc("questions_stats", { ...range, p_granularity: "day" }),
        supabase.rpc("questions_stats", {
          p_granularity: "day",
          p_from: prevFrom.toISOString(),
          p_to: prevTo.toISOString(),
        }),
        supabase.rpc("questions_stats_over_time", { ...range, p_granularity: rpcGranularity }),
      ]);
      const error = current.error ?? overTime.error;
      if (error) throw error;

      return {
        current: toTotals(current.data?.[0]),
        previous: toTotals(previous.data?.[0]),
        trend: buildTrend((overTime.data ?? []) as OverTimeRow[], from, to, bucket),
        days: Math.max(1, differenceInCalendarDays(to, from) + 1),
      };
    },
  });
}

// ---------------------------------------------------------------- UI

function Delta({ value, suffix, invert = false }: { value: number | null; suffix: string; invert?: boolean }) {
  if (value === null) return <span className="text-xs text-muted-foreground">sem dados anteriores</span>;
  const rounded = Math.round(value * 10) / 10;
  const up = rounded > 0;
  const flat = rounded === 0;
  const good = invert ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold",
        flat
          ? "bg-muted text-muted-foreground"
          : good
            ? "bg-success/10 text-success"
            : "bg-destructive/10 text-destructive",
      )}
    >
      <Icon className="size-3" />
      {up ? "+" : ""}
      {rounded.toLocaleString("pt-BR")}
      {suffix}
    </span>
  );
}

function KpiCard({
  icon: Icon,
  tone,
  label,
  value,
  footer,
  loading,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  value: React.ReactNode;
  footer?: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-card p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className={cn("hidden size-10 shrink-0 items-center justify-center rounded-lg sm:flex", tone)}>
          <Icon className="size-5" />
        </span>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      {loading ? (
        <div className="mt-4 h-8 w-24 animate-pulse rounded-lg bg-muted" />
      ) : (
        <p className="mt-2 text-2xl sm:mt-4 sm:text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      )}
      <div className="mt-2 flex min-h-5 flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {!loading && footer}
      </div>
    </div>
  );
}

function Card({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-border/60 bg-card p-5 sm:p-6", className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <Icon className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 px-6 py-10 text-center">
      <BarChart3 className="size-6 text-muted-foreground" />
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <Link to="/questoes" className="mt-3 text-xs font-semibold text-primary hover:underline">
        Resolver questões
      </Link>
    </div>
  );
}

const CHARTS = [
  { value: "volume", label: "Questões" },
  { value: "accuracy", label: "Taxa de acerto" },
] as const;

export default function StatisticsPage() {
  usePageTitle("Meu desempenho");
  const [period, setPeriod] = useState<Period>("30d");
  const [chart, setChart] = useState<"volume" | "accuracy">("volume");
  const { data, isLoading, isError } = useStatistics(period);
  const { streak, bestStreak } = useUserActivity();
  const caption = PERIODS.find((p) => p.value === period)!.caption;

  const current = data?.current;
  const previous = data?.previous;
  const hasData = !!current && current.total > 0;

  const accuracyDelta = current && previous && previous.total > 0 ? current.accuracy - previous.accuracy : null;
  const volumeDelta =
    current && previous && previous.total > 0 ? ((current.total - previous.total) / previous.total) * 100 : null;

  return (
    <main className="min-h-full w-full">
      <PageHeader
        breadcrumb={[{ label: "Meu desempenho" }]}
        title="Meu desempenho"
        description="Sua evolução, seus pontos fortes e onde vale a pena focar."
        actions={<SegmentedControl ariaLabel="Período" options={PERIODS} value={period} onChange={setPeriod} />}
      />
      <div className="page-container space-y-6 pb-12">
        {isError && (
          <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            Não foi possível carregar suas estatísticas. Tente de novo em instantes.
          </p>
        )}

        {/* Indicadores */}
        <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <KpiCard
            icon={Target}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Taxa de acerto"
            loading={isLoading}
            value={
              hasData ? <span className={accuracyText(current.accuracy)}>{Math.round(current.accuracy)}%</span> : "—"
            }
            footer={
              hasData && (
                <>
                  <Delta value={accuracyDelta} suffix=" p.p." />
                  {accuracyDelta !== null && <span>vs. período anterior</span>}
                </>
              )
            }
          />
          <KpiCard
            icon={ListChecks}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Questões respondidas"
            loading={isLoading}
            value={(current?.total ?? 0).toLocaleString("pt-BR")}
            footer={
              <>
                <Delta value={volumeDelta} suffix="%" />
                {data && <span>~{Math.round((current?.total ?? 0) / data.days)} por dia</span>}
              </>
            }
          />
          <KpiCard
            icon={CheckCircle2}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Acertos"
            loading={isLoading}
            value={(current?.correct ?? 0).toLocaleString("pt-BR")}
            footer={
              <span>
                <span className="font-medium text-destructive">
                  {(current?.incorrect ?? 0).toLocaleString("pt-BR")}
                </span>{" "}
                erros {caption}
              </span>
            }
          />
          <KpiCard
            icon={Flame}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Sequência atual"
            value={`${streak} ${streak === 1 ? "dia" : "dias"}`}
            footer={
              <span className="flex items-center gap-1">
                <Trophy className="size-3.5" />
                Recorde: {Math.max(bestStreak, streak)} {Math.max(bestStreak, streak) === 1 ? "dia" : "dias"}
              </span>
            }
          />
        </section>

        {/* Evolução */}
        <Card
          icon={TrendingUp}
          title="Evolução"
          description={
            chart === "volume" ? `Questões corretas e incorretas ${caption}` : `Sua taxa de acerto ${caption}`
          }
          action={<SegmentedControl ariaLabel="Gráfico" size="sm" options={CHARTS} value={chart} onChange={setChart} />}
        >
          {isLoading ? (
            <div className="h-[300px] animate-pulse rounded-xl bg-muted/60" />
          ) : !hasData ? (
            <Empty text={`Nenhuma questão respondida ${caption}.`} />
          ) : (
            <>
              {chart === "volume" ? <VolumeChart data={data!.trend} /> : <AccuracyChart data={data!.trend} />}
              {chart === "volume" && (
                <div className="mt-3 flex justify-center gap-5 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-success" /> Corretas
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-destructive" /> Incorretas
                  </span>
                </div>
              )}
            </>
          )}
        </Card>

        <ImprovementSection />
      </div>
    </main>
  );
}
