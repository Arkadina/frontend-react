import { useMemo, useState } from "react";
import { ChevronRight, EyeOff, FileText, FolderOpen, Lock, Search, Unlink } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import type { Catalog, ExamRow, Selection, SeriesRow } from "@/pages/admin/lib/types";
import { InstitutionLogo, Segmented } from "@/pages/admin/components/form";

type Visibility = "all" | "visible" | "hidden";

type Props = {
  catalog: Catalog | undefined;
  isLoading: boolean;
  selection: Selection;
  onSelect: (selection: Selection) => void;
};

export function examLabel(exam: ExamRow) {
  return exam.options?.length ? exam.options.join(", ") : exam.title;
}

export function CatalogTree({ catalog, isLoading, selection, onSelect }: Props) {
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("all");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const groups = useMemo(() => {
    if (!catalog) return { series: [], orphans: [] as ExamRow[] };

    const term = search.trim().toLowerCase();
    const examsBySeries = new Map<string, ExamRow[]>();
    const orphans: ExamRow[] = [];

    for (const exam of catalog.exams) {
      if (exam.exam_series_id && catalog.series.some((series) => series.id === exam.exam_series_id)) {
        const list = examsBySeries.get(exam.exam_series_id) ?? [];
        list.push(exam);
        examsBySeries.set(exam.exam_series_id, list);
      } else {
        orphans.push(exam);
      }
    }

    const matchesText = (...values: (string | number | null | undefined)[]) =>
      !term ||
      values.some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      );

    const matchesVisibility = (isVisible: boolean | null) =>
      visibility === "all" || (visibility === "visible" ? Boolean(isVisible) : !isVisible);

    const series = catalog.series
      .map((item) => {
        const exams = examsBySeries.get(item.id) ?? [];
        const seriesMatches = matchesText(item.title, item.institution, item.year, item.stage);
        const visibleExams = seriesMatches
          ? exams
          : exams.filter((exam) => matchesText(exam.title, exam.options?.join(" "), exam.id));
        return { item, exams: visibleExams, matches: seriesMatches || visibleExams.length > 0 };
      })
      .filter(({ item, matches }) => matches && matchesVisibility(item.is_visible));

    return {
      series,
      orphans: orphans.filter(
        (exam) =>
          matchesText(exam.title, exam.institution, exam.year, exam.options?.join(" ")) &&
          matchesVisibility(exam.is_visible),
      ),
    };
  }, [catalog, search, visibility]);

  function toggle(id: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const total = groups.series.length + groups.orphans.length;

  return (
    <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card xl:sticky xl:top-4 xl:max-h-[calc(100dvh-6rem)]">
      <div className="space-y-3 border-b border-border/60 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar série, prova, ano, ID…"
            className="h-9 rounded-lg pl-9 text-sm"
          />
        </div>
        <Segmented
          label="Visibilidade"
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: "all", label: "Todas" },
            { value: "visible", label: "Visíveis" },
            { value: "hidden", label: "Ocultas" },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2 max-xl:max-h-[50dvh]">
        {isLoading ? (
          <div className="space-y-2 p-1">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : total === 0 ? (
          <p className="px-3 py-10 text-center text-sm text-muted-foreground">Nada encontrado.</p>
        ) : (
          <ul className="space-y-1">
            {groups.series.map(({ item, exams }) => {
              const isOpen = !collapsed.has(item.id) || Boolean(search.trim());
              return (
                <SeriesNode
                  key={item.id}
                  series={item}
                  exams={exams}
                  isOpen={isOpen}
                  onToggle={() => toggle(item.id)}
                  selection={selection}
                  onSelect={onSelect}
                />
              );
            })}

            {groups.orphans.length > 0 && (
              <li className="pt-3">
                <p className="flex items-center gap-1.5 px-3 pb-1 text-xs font-semibold text-muted-foreground/80">
                  <Unlink className="size-3" />
                  Provas sem série
                </p>
                <ul className="space-y-0.5">
                  {groups.orphans.map((exam) => (
                    <ExamNode
                      key={exam.id}
                      exam={exam}
                      label={exam.title}
                      isSelected={selection?.kind === "exam" && selection.id === exam.id}
                      onSelect={() => onSelect({ kind: "exam", id: exam.id })}
                    />
                  ))}
                </ul>
              </li>
            )}
          </ul>
        )}
      </div>
    </aside>
  );
}

function SeriesNode({
  series,
  exams,
  isOpen,
  onToggle,
  selection,
  onSelect,
}: {
  series: SeriesRow;
  exams: ExamRow[];
  isOpen: boolean;
  onToggle: () => void;
  selection: Selection;
  onSelect: (selection: Selection) => void;
}) {
  const isSelected = selection?.kind === "series" && selection.id === series.id;

  return (
    <li>
      <div
        className={cn(
          "group flex items-center gap-1 rounded-xl pr-2 transition-colors",
          isSelected ? "bg-primary/10" : "hover:bg-muted/70",
        )}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? "Recolher série" : "Expandir série"}
          aria-expanded={isOpen}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
        >
          <ChevronRight className={cn("size-4 transition-transform", isOpen && "rotate-90")} />
        </button>

        <button
          type="button"
          onClick={() => onSelect({ kind: "series", id: series.id })}
          className="flex min-w-0 flex-1 items-center gap-2.5 py-2 text-left"
        >
          <InstitutionLogo institution={series.institution} size="sm" />
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                "block truncate text-sm font-semibold",
                isSelected ? "text-primary-soft-foreground" : "text-foreground",
              )}
            >
              {series.title || "Série sem título"}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {[series.institution, series.year, series.stage].filter(Boolean).join(" · ") || "Sem dados"}
            </span>
          </span>
        </button>

        {!series.is_visible && <EyeOff className="size-3.5 shrink-0 text-muted-foreground/70" aria-label="Oculta" />}
        <span className="shrink-0 rounded-md bg-muted px-1.5 text-xs font-medium tabular-nums text-muted-foreground">
          {exams.length}
        </span>
      </div>

      {isOpen && (
        <ul className="ml-[22px] space-y-0.5 border-l border-border/70 py-0.5 pl-2">
          {exams.map((exam) => (
            <ExamNode
              key={exam.id}
              exam={exam}
              label={examLabel(exam)}
              isSelected={selection?.kind === "exam" && selection.id === exam.id}
              onSelect={() => onSelect({ kind: "exam", id: exam.id })}
            />
          ))}
          <li>
            <button
              type="button"
              onClick={() => onSelect({ kind: "new-exam", seriesId: series.id })}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-primary-soft-foreground"
            >
              <span className="flex size-5 items-center justify-center text-base leading-none">+</span>
              Nova prova
            </button>
          </li>
        </ul>
      )}
    </li>
  );
}

function ExamNode({
  exam,
  label,
  isSelected,
  onSelect,
}: {
  exam: ExamRow;
  label: string;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const expected = exam.total_questions ?? 0;
  const mismatch = expected > 0 && exam.linked_questions !== expected;

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors",
          isSelected ? "bg-primary/10 text-primary-soft-foreground" : "text-foreground hover:bg-muted/70",
        )}
      >
        {isSelected ? (
          <FolderOpen className="size-4 shrink-0" />
        ) : (
          <FileText className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{label}</span>
        <span
          className={cn("size-2 shrink-0 rounded-full", exam.is_reviewed ? "bg-success" : "bg-warning")}
          role="img"
          aria-label={exam.is_reviewed ? "Revisada" : "Não revisada"}
          title={exam.is_reviewed ? "Revisada" : "Não revisada"}
        />
        {exam.is_private && <Lock className="size-3 shrink-0 text-muted-foreground/70" aria-label="Privada" />}
        {!exam.is_visible && <EyeOff className="size-3 shrink-0 text-muted-foreground/70" aria-label="Oculta" />}
        <span
          className={cn(
            "shrink-0 text-xs tabular-nums",
            mismatch ? "font-semibold text-warning-strong" : "text-muted-foreground",
          )}
          title={mismatch ? "Questões vinculadas diferem do total informado" : "Questões vinculadas"}
        >
          {exam.linked_questions}
          {expected > 0 && `/${expected}`}
        </span>
      </button>
    </li>
  );
}
