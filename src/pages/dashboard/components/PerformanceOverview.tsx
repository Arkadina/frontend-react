import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { endOfToday, formatISO, startOfToday, subDays } from "date-fns";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  ListChecks,
  TrendingDown,
  TrendingUp,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";

import { disciplineConfig } from "@/constants/disciplines";

type Period = "day" | "week" | "month";

const PERIODS: { value: Period; label: string; days: number; caption: string }[] = [
  { value: "day", label: "Hoje", days: 0, caption: "hoje" },
  { value: "week", label: "7 dias", days: 6, caption: "nos últimos 7 dias" },
  { value: "month", label: "30 dias", days: 29, caption: "nos últimos 30 dias" },
];

type SubjectRow = { subject: string; correct_questions: number | string; incorrect_questions: number | string };

const accuracyTone = (pct: number) =>
  pct >= 70 ? "text-success" : pct >= 40 ? "text-warning-strong" : "text-destructive";
const accuracyBar = (pct: number) => (pct >= 70 ? "bg-success" : pct >= 40 ? "bg-warning" : "bg-destructive");

function AccuracyRing({ value, total }: { value: number; total: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);

  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="10" className="stroke-muted" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={total > 0 ? offset : circumference}
          className="stroke-primary transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tabular-nums">{total > 0 ? Math.round(value) : 0}%</span>
        <span className="text-xs text-muted-foreground">de acerto</span>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: number; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border p-3">
      <span className={cn("flex size-9 items-center justify-center rounded-lg", tone)}>
        <Icon className="size-4" />
      </span>
      <div>
        <p className="text-xl font-semibold leading-none tabular-nums">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export default function PerformanceOverview() {
  const userId = useUserStore((state) => state.user?.id);
  const [period, setPeriod] = useState<Period>("day");
  const current = PERIODS.find((p) => p.value === period)!;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard-performance", userId, period],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await createClient().rpc("questions_stats_by_subject_over_time", {
        p_granularity: "day",
        p_from: formatISO(subDays(startOfToday(), current.days)),
        p_to: formatISO(endOfToday()),
      });
      if (error) throw error;
      return (data ?? []) as SubjectRow[];
    },
  });

  const stats = useMemo(() => {
    // A RPC devolve uma linha por matéria e por dia: soma por matéria.
    const bySubject = new Map<string, { correct: number; incorrect: number }>();
    for (const row of data ?? []) {
      const entry = bySubject.get(row.subject) ?? { correct: 0, incorrect: 0 };
      entry.correct += Number(row.correct_questions || 0);
      entry.incorrect += Number(row.incorrect_questions || 0);
      bySubject.set(row.subject, entry);
    }
    const subjects = Array.from(bySubject.entries())
      .map(([subject, s]) => {
        const total = s.correct + s.incorrect;
        return { subject, ...s, total, accuracy: total ? (s.correct / total) * 100 : 0 };
      })
      .filter((s) => s.total > 0);

    const correct = subjects.reduce((sum, s) => sum + s.correct, 0);
    const incorrect = subjects.reduce((sum, s) => sum + s.incorrect, 0);
    const total = correct + incorrect;
    const ranked = [...subjects].sort((a, b) => b.accuracy - a.accuracy);

    return {
      correct,
      incorrect,
      total,
      accuracy: total ? (correct / total) * 100 : 0,
      subjects: [...subjects].sort((a, b) => b.total - a.total).slice(0, 5),
      best: ranked[0],
      worst: ranked.length > 1 ? ranked[ranked.length - 1] : undefined,
    };
  }, [data]);

  return (
    <Card className="min-w-0">
      <CardContent className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Seu desempenho</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {stats.total} {stats.total === 1 ? "questão respondida" : "questões respondidas"} {current.caption}
            </p>
          </div>
          <div className="flex rounded-lg bg-muted p-1" role="group" aria-label="Período">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                aria-pressed={period === p.value}
                onClick={() => setPeriod(p.value)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  period === p.value ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="mt-6 flex flex-col gap-6 sm:flex-row">
            <div className="size-36 animate-pulse rounded-full bg-muted" />
            <div className="grid flex-1 gap-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          </div>
        ) : isError ? (
          <p className="mt-6 text-sm text-muted-foreground">Não foi possível carregar seu desempenho.</p>
        ) : stats.total === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-border/80 px-6 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
              <ListChecks className="size-6" />
            </span>
            <p className="mt-3 text-sm font-semibold">Nenhuma questão {current.caption}</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Resolva algumas questões para ver sua taxa de acerto e suas matérias mais fortes.
            </p>
            <Link
              to="/questoes"
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Resolver questões <ArrowRight className="size-3.5" />
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-stretch">
              <AccuracyRing value={stats.accuracy} total={stats.total} />
              <div className="grid w-full flex-1 gap-2 sm:grid-cols-3 sm:content-center">
                <Stat
                  icon={ListChecks}
                  label="Respondidas"
                  value={stats.total}
                  tone="bg-primary-soft text-primary-soft-foreground"
                />
                <Stat icon={CheckCircle2} label="Acertos" value={stats.correct} tone="bg-success/10 text-success" />
                <Stat icon={XCircle} label="Erros" value={stats.incorrect} tone="bg-destructive/10 text-destructive" />
                {(stats.best || stats.worst) && (
                  <div className="grid gap-2 sm:col-span-3 sm:grid-cols-2">
                    {stats.best && (
                      <p className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-xs">
                        <TrendingUp className="size-3.5 shrink-0 text-success" />
                        <span className="text-muted-foreground">Melhor:</span>
                        <span className="truncate font-medium">{stats.best.subject}</span>
                        <span className="ml-auto font-semibold tabular-nums">{Math.round(stats.best.accuracy)}%</span>
                      </p>
                    )}
                    {stats.worst && (
                      <p className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs">
                        <TrendingDown className="size-3.5 shrink-0 text-destructive" />
                        <span className="text-muted-foreground">Revisar:</span>
                        <span className="truncate font-medium">{stats.worst.subject}</span>
                        <span className="ml-auto font-semibold tabular-nums">{Math.round(stats.worst.accuracy)}%</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-5">
              <h3 className="mb-3 text-sm font-semibold">Por matéria</h3>
              <ul className="space-y-3">
                {stats.subjects.map((s) => {
                  const config = disciplineConfig[s.subject] ?? {
                    color: "bg-muted text-muted-foreground",
                    icon: Layers,
                  };
                  const Icon = config.icon;
                  return (
                    <li key={s.subject} className="flex items-center gap-3">
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", config.color)}>
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="truncate font-medium">{s.subject}</span>
                          <span className="shrink-0 text-muted-foreground">
                            {s.correct}/{s.total} ·{" "}
                            <span className={cn("font-semibold", accuracyTone(s.accuracy))}>
                              {Math.round(s.accuracy)}%
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn("h-full rounded-full transition-all duration-500", accuracyBar(s.accuracy))}
                            style={{ width: `${s.accuracy}%` }}
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
