import { useMemo, useState } from "react";
import { ChevronRight, Info } from "lucide-react";

import { cn } from "@/lib/utils";
import { OutcomeLegend, SegmentedBar, StatsTooltip } from "@/pages/simulados/components/result/ResultCharts";
import {
  type Dimension,
  type GroupStats,
  type SortKey,
  formatPct,
  formatSeconds,
  sortGroups,
} from "@/pages/simulados/components/result/stats";

const DIMENSIONS: { value: Dimension; label: string }[] = [
  { value: "subject", label: "Matérias" },
  { value: "category", label: "Categorias" },
  { value: "sub_category", label: "Subcategorias" },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: "misses", label: "Mais erros" },
  { value: "accuracy", label: "Menor aproveitamento" },
  { value: "total", label: "Mais questões" },
];

/** Below this many graded questions the accuracy is too noisy to read alone. */
const SMALL_SAMPLE = 3;

type Props = {
  groupsByDimension: Record<Dimension, GroupStats[]>;
  overallAccuracy: number;
  onSelectGroup: (group: GroupStats) => void;
};

export default function PerformanceBreakdown({ groupsByDimension, overallAccuracy, onSelectGroup }: Props) {
  const [dimension, setDimension] = useState<Dimension>("subject");
  const [sort, setSort] = useState<SortKey>("misses");

  const rows = useMemo(() => sortGroups(groupsByDimension[dimension], sort), [groupsByDimension, dimension, sort]);
  const hasPending = rows.some((r) => r.pending > 0);

  return (
    <section className="rounded-xl border border-border bg-card">
      <header className="flex flex-col gap-4 border-b border-border px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Desempenho por conteúdo</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Onde você acertou e errou. Seu aproveitamento geral foi de{" "}
              <span className="font-medium tabular-nums text-foreground">{formatPct(overallAccuracy)}</span>.
            </p>
          </div>

          <SegmentedControl options={DIMENSIONS} value={dimension} onChange={setDimension} label="Agrupar por" />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <OutcomeLegend outcomes={hasPending ? ["correct", "wrong", "blank", "pending"] : undefined} showMarker />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Ordenar por
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {/* Column headings (desktop) */}
      <div
        className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_64px_80px_72px_20px] items-center gap-4 px-6 pb-1 pt-3 text-xs font-semibold text-muted-foreground md:grid"
        aria-hidden
      >
        <span>Conteúdo</span>
        <span>Resultado</span>
        <span className="text-right">Aprov.</span>
        <span className="text-right">Tempo total</span>
        <span className="text-right">Média/questão</span>
        <span />
      </div>

      <ul className="divide-y divide-border/60 px-2 pb-2 md:divide-y-0">
        {rows.length === 0 && (
          <li className="px-4 py-10 text-center text-sm text-muted-foreground">Sem dados para exibir.</li>
        )}

        {rows.map((g) => {
          const small = g.graded < SMALL_SAMPLE;
          return (
            <li key={g.key}>
              <StatsTooltip
                title={g.label}
                subtitle={g.parent}
                rows={[
                  { label: "Acertos", value: `${g.correct}`, outcome: "correct" },
                  { label: "Erros", value: `${g.wrong}`, outcome: "wrong" },
                  { label: "Em branco", value: `${g.blank}`, outcome: "blank" },
                  ...(g.pending ? [{ label: "Pendentes", value: `${g.pending}`, outcome: "pending" as const }] : []),
                  { label: "Aproveitamento", value: formatPct(g.accuracy, 1) },
                  { label: "Tempo total", value: formatSeconds(g.totalTime) },
                  { label: "Média por questão", value: formatSeconds(g.avgTime) },
                ]}
                footer={"Clique para revisar as questões deste grupo."}
              >
                <button
                  type="button"
                  onClick={() => onSelectGroup(g)}
                  className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 md:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_64px_80px_72px_20px] md:px-4"
                >
                  {/* Label */}
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <p className="truncate text-sm font-medium text-foreground">{g.label}</p>
                      {small && (
                        <Info className="h-3 w-3 shrink-0 text-muted-foreground/70" aria-label="Amostra pequena" />
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {g.parent ? `${g.parent} · ` : ""}
                      <span className="tabular-nums">
                        {g.correct}/{g.graded || g.total}
                      </span>{" "}
                      {g.total === 1 ? "questão" : "questões"}
                      {g.totalTime != null && (
                        <span className="tabular-nums md:hidden">
                          {" "}
                          · {formatSeconds(g.totalTime)} (média {formatSeconds(g.avgTime)})
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Accuracy (mobile, top-right) */}
                  <span className="text-sm font-semibold tabular-nums text-foreground md:hidden">
                    {formatPct(g.accuracy)}
                  </span>

                  {/* Bar */}
                  <SegmentedBar
                    className="col-span-2 md:col-span-1"
                    segments={[
                      { outcome: "correct", value: g.correct },
                      { outcome: "wrong", value: g.wrong },
                      { outcome: "blank", value: g.blank },
                      { outcome: "pending", value: g.pending },
                    ]}
                    ariaLabel={`${g.label}: ${g.correct} acertos, ${g.wrong} erros, ${g.blank} em branco`}
                  />

                  {/* Desktop columns */}
                  <span className="hidden text-right text-sm font-semibold tabular-nums text-foreground md:block">
                    {formatPct(g.accuracy)}
                  </span>
                  <span className="hidden text-right text-xs font-medium tabular-nums text-foreground md:block">
                    {formatSeconds(g.totalTime)}
                  </span>
                  <span className="hidden text-right text-xs tabular-nums text-muted-foreground md:block">
                    {formatSeconds(g.avgTime)}
                  </span>
                  <ChevronRight className="hidden h-4 w-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground md:block" />
                </button>
              </StatsTooltip>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex self-start rounded-xl bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
            value === o.value ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
