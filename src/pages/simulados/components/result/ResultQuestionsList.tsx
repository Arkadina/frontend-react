import { memo } from "react";
import { Check, Clock, Minus, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ExamQuestionAnswer } from "@/pages/simulados/ExamResultPage";
import { type QuestionOutcome, formatSeconds, getOutcome } from "@/pages/simulados/components/result/stats";

export type ReviewFilter = "all" | QuestionOutcome | "group";

const FILTER_LABELS: Record<Exclude<ReviewFilter, "group">, string> = {
  all: "Todas",
  wrong: "Erros",
  blank: "Em branco",
  correct: "Acertos",
  pending: "Pendentes",
};

type Props = {
  data: ExamQuestionAnswer[];
  visibleIndexes: number[];
  selectedIndex: number;
  filter: ReviewFilter;
  counts: Record<Exclude<ReviewFilter, "group">, number>;
  groupLabel: string | null;
  onFilterChange: (f: ReviewFilter) => void;
  onSelect: (i: number) => void;
};

const letter = (i: number | null | undefined) =>
  i == null || Number.isNaN(Number(i)) ? "–" : String.fromCharCode(65 + Number(i));

export default function ResultQuestionsList({
  data,
  visibleIndexes,
  selectedIndex,
  filter,
  counts,
  groupLabel,
  onFilterChange,
  onSelect,
}: Props) {
  const filters = (["all", "wrong", "blank", "correct", "pending"] as const).filter(
    (f) => f !== "pending" || counts.pending > 0,
  );

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card">
      {/* Filters */}
      <div className="border-b border-border p-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar questões">
          {filters.map((f) => (
            <FilterChip
              key={f}
              active={filter === f}
              label={FILTER_LABELS[f]}
              count={counts[f]}
              outcome={f === "all" ? undefined : f}
              onClick={() => onFilterChange(f)}
            />
          ))}
          {groupLabel && (
            <button
              type="button"
              role="tab"
              aria-selected={filter === "group"}
              onClick={() => onFilterChange(filter === "group" ? "all" : "group")}
              className={cn(
                "inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                filter === "group"
                  ? "border-primary/30 bg-primary-soft text-primary-soft-foreground"
                  : "border-dashed border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="truncate">{groupLabel}</span>
              {filter === "group" && <X className="h-3 w-3 shrink-0" />}
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <ol className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 max-xl:max-h-72">
        {visibleIndexes.length === 0 && (
          <li className="px-3 py-10 text-center text-sm text-muted-foreground">Nenhuma questão neste filtro.</li>
        )}
        {visibleIndexes.map((i) => (
          <QuestionRow key={i} index={i} item={data[i]} selected={selectedIndex === i} onSelect={onSelect} />
        ))}
      </ol>
    </aside>
  );
}

function FilterChip({
  active,
  label,
  count,
  outcome,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  outcome?: QuestionOutcome;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      disabled={count === 0 && !active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-40",
        active
          ? "bg-primary-soft text-primary-soft-foreground"
          : "bg-muted text-muted-foreground hover:text-foreground",
      )}
    >
      {outcome && <span className={cn("h-1.5 w-1.5 rounded-full", DOT[outcome])} />}
      {label}
      <span className={cn("tabular-nums", active ? "text-background/70" : "text-muted-foreground/70")}>{count}</span>
    </button>
  );
}

const DOT: Record<QuestionOutcome, string> = {
  correct: "bg-success",
  wrong: "bg-destructive",
  blank: "bg-muted-foreground/40",
  pending: "bg-warning",
};

const BADGE: Record<QuestionOutcome, string> = {
  correct: "bg-success/10 text-success",
  wrong: "bg-destructive/10 text-destructive",
  blank: "bg-muted text-muted-foreground",
  pending: "bg-warning/10 text-warning-strong",
};

const QuestionRow = memo(function QuestionRow({
  index,
  item,
  selected,
  onSelect,
}: {
  index: number;
  item: ExamQuestionAnswer;
  selected: boolean;
  onSelect: (i: number) => void;
}) {
  const outcome = getOutcome(item);
  const number = item.exam_question_number ?? index + 1;
  const isObjective = item.type !== "dissertative";
  const time = Number(item.duration_time) > 0 ? Number(item.duration_time) : null;

  return (
    <li style={{ contentVisibility: "auto", containIntrinsicSize: "auto 56px" }}>
      <button
        type="button"
        onClick={() => onSelect(index)}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
          selected ? "bg-primary/10" : "hover:bg-muted/70",
        )}
      >
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold tabular-nums",
            BADGE[outcome],
          )}
        >
          {number}
        </span>

        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-sm font-medium", selected ? "text-primary" : "text-foreground")}>
            {item.subject}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {item.category ?? item.sub_category ?? "Sem categoria"}
          </span>
        </span>

        <span className="flex shrink-0 flex-col items-end gap-0.5">
          {isObjective ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
              {outcome === "correct" && (
                <>
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden />
                  <span className="text-foreground">{letter(item.answer)}</span>
                </>
              )}
              {outcome === "wrong" && (
                <>
                  <span className="text-muted-foreground line-through">{letter(item.answer)}</span>
                  <span className="text-foreground">{letter(item.correct_answer)}</span>
                </>
              )}
              {outcome === "blank" && (
                <>
                  <Minus className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                  <span className="text-foreground">{letter(item.correct_answer)}</span>
                </>
              )}
            </span>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">
              {outcome === "pending"
                ? "Pendente"
                : outcome === "blank"
                  ? "Em branco"
                  : outcome === "correct"
                    ? "Certa"
                    : "Errada"}
            </span>
          )}
          {time != null && (
            <span className="inline-flex items-center gap-0.5 text-xs tabular-nums text-muted-foreground">
              <Clock className="h-2.5 w-2.5" aria-hidden />
              {formatSeconds(time)}
            </span>
          )}
        </span>
      </button>
    </li>
  );
});
