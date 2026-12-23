import React, { useMemo, useState } from "react";
import { Target, ThumbsUp, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { SegmentedControl } from "@/pages/simulados/components/result/PerformanceBreakdown";
import {
  type Dimension,
  type GroupStats,
  formatPct,
  strongest,
  weakest,
} from "@/pages/simulados/components/result/stats";

const OPTIONS: { value: Dimension; label: string }[] = [
  { value: "subject", label: "Matérias" },
  { value: "category", label: "Categorias" },
  { value: "sub_category", label: "Subcategorias" },
];

type Props = {
  groupsByDimension: Record<Dimension, GroupStats[]>;
  onSelectGroup: (group: GroupStats) => void;
};

export default function HitMissRanking({ groupsByDimension, onSelectGroup }: Props) {
  const [dimension, setDimension] = useState<Dimension>("category");

  const groups = groupsByDimension[dimension];
  const misses = useMemo(() => weakest(groups), [groups]);
  const hits = useMemo(() => strongest(groups), [groups]);

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-foreground">Onde você mais erra e mais acerta</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Identifique suas dificuldades e acompanhe seus pontos fortes.
          </p>
        </div>

        <SegmentedControl options={OPTIONS} value={dimension} onChange={setDimension} label="Ranking por" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RankingCard
          title="Prioridades de revisão"
          subtitle="Onde concentrar seus estudos"
          icon={Target}
          tone="bad"
          items={misses}
          metric={(g) => ({
            value: `${g.misses}`,
            unit: g.misses === 1 ? "erro" : "erros",
            share: g.total ? (g.misses / g.total) * 100 : 0,
            detail: `${g.total} ${g.total === 1 ? "questão" : "questões"} · ${formatPct(g.accuracy)} de acerto`,
          })}
          empty="Nenhum erro encontrado. Excelente resultado!"
          onSelect={onSelectGroup}
        />

        <RankingCard
          title="Seus pontos fortes"
          subtitle="Onde você tem melhor desempenho"
          icon={ThumbsUp}
          tone="good"
          items={hits}
          metric={(g) => ({
            value: formatPct(g.accuracy),
            unit: "",
            share: g.accuracy ?? 0,
            detail: `${g.correct} de ${g.graded} ${g.graded === 1 ? "questão correta" : "questões corretas"}`,
          })}
          empty="Ainda não há acertos neste agrupamento."
          onSelect={onSelectGroup}
        />
      </div>
    </section>
  );
}

function RankingCard({
  title,
  subtitle,
  icon: Icon,
  tone,
  items,
  metric,
  empty,
  onSelect,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: "good" | "bad";
  items: GroupStats[];
  metric: (g: GroupStats) => {
    value: string;
    unit: string;
    share: number;
    detail: string;
  };
  empty: string;
  onSelect: (g: GroupStats) => void;
}) {
  const isBad = tone === "bad";

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              isBad ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success",
            )}
          >
            <Icon className="h-[18px] w-[18px]" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-foreground">{title}</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-1 text-xs font-medium",
            isBad ? "bg-destructive/10 text-destructive" : "bg-success/10 text-success",
          )}
        >
          {items.length} {items.length === 1 ? "item" : "itens"}
        </span>
      </div>

      <div className="mx-5 border-t border-border/70" />

      {items.length === 0 ? (
        <div className="flex min-h-48 flex-col items-center justify-center gap-2 px-5 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
            <Icon className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="max-w-52 text-xs leading-relaxed text-muted-foreground">{empty}</p>
        </div>
      ) : (
        <ol className="space-y-0.5 p-2">
          {items.map((g, i) => {
            const m = metric(g);
            const share = Math.min(100, Math.max(0, m.share));

            return (
              <li key={g.key}>
                <button
                  type="button"
                  onClick={() => onSelect(g)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  {/* Position */}
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums",
                      i === 0
                        ? isBad
                          ? "bg-destructive/10 text-destructive"
                          : "bg-success/10 text-success"
                        : "text-muted-foreground",
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-[13px] font-medium text-foreground">{g.label}</p>

                      <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {m.value}
                        {m.unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{m.unit}</span>}
                      </p>
                    </div>

                    {/* Progress */}
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-500",
                          isBad ? "bg-destructive" : "bg-success",
                        )}
                        style={{ width: `${share}%` }}
                      />
                    </div>

                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {g.parent ? `${g.parent} · ` : ""}
                      {m.detail}
                    </p>
                  </div>

                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/0 transition-all group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
