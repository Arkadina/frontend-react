import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, EyeOff, FileStack, FolderTree, Layers, Loader2, Plus, ShieldAlert } from "lucide-react";

import PageHeader from "@/components/shared/PageHeader";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/providers/UserStoreProvider";
import { cn } from "@/lib/utils";

import { adminKeys, fetchCatalog } from "@/pages/admin/lib/api";
import type { ExamRow, Selection } from "@/pages/admin/lib/types";
import { CatalogTree } from "@/pages/admin/components/CatalogTree";
import { ExamEditor } from "@/pages/admin/components/ExamEditor";
import { SeriesEditor } from "@/pages/admin/components/SeriesEditor";

export default function AdminPage() {
  usePageTitle("Banco de simulados");
  const user = useUserStore((state) => state.user);
  const isAdmin = user?.role === "admin";

  const queryClient = useQueryClient();
  const {
    data: catalog,
    isLoading,
    error,
  } = useQuery({
    queryKey: adminKeys.catalog,
    queryFn: fetchCatalog,
    enabled: isAdmin,
  });

  const [selection, setSelection] = useState<Selection>(null);

  const refreshCatalog = () => queryClient.invalidateQueries({ queryKey: adminKeys.catalog });

  const derived = useMemo(() => {
    const series = catalog?.series ?? [];
    const exams = catalog?.exams ?? [];
    const seriesIds = new Set(series.map((item) => item.id));
    const examsBySeries = new Map<string, ExamRow[]>();
    for (const exam of exams) {
      if (!exam.exam_series_id || !seriesIds.has(exam.exam_series_id)) continue;
      examsBySeries.set(exam.exam_series_id, [...(examsBySeries.get(exam.exam_series_id) ?? []), exam]);
    }

    return {
      examsBySeries,
      seriesTitleById: new Map(series.map((item) => [item.id, item.title ?? "Série sem título"])),
      stats: {
        series: series.length,
        visibleSeries: series.filter((item) => item.is_visible).length,
        exams: exams.length,
        orphans: exams.filter((exam) => !exam.exam_series_id || !seriesIds.has(exam.exam_series_id)).length,
        linked: exams.reduce((sum, exam) => sum + exam.linked_questions, 0),
        mismatched: exams.filter(
          (exam) => (exam.total_questions ?? 0) > 0 && exam.linked_questions !== exam.total_questions,
        ).length,
      },
    };
  }, [catalog]);

  if (!user) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <ShieldAlert className="size-7" />
        </div>
        <h1 className="text-2xl font-semibold text-foreground">Acesso restrito</h1>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">Esta área é exclusiva para administradores.</p>
      </div>
    );
  }

  const selectedSeries =
    selection?.kind === "series" ? (catalog?.series.find((item) => item.id === selection.id) ?? null) : null;
  const selectedExam =
    selection?.kind === "exam" ? (catalog?.exams.find((item) => item.id === selection.id) ?? null) : null;

  return (
    <div className="w-full pb-12">
      <PageHeader
        className="max-w-[1600px]"
        breadcrumb={[{ label: "Banco de simulados" }]}
        title="Banco de simulados"
        description="Uma série é o simulado que o aluno vê. Cada prova é uma opção dela, com as próprias questões."
        actions={
          <>
            <Button
              variant="outline"
              className="h-10 px-4"
              onClick={() => setSelection({ kind: "new-exam", seriesId: null })}
            >
              <Plus className="size-4" />
              Nova prova
            </Button>
            <Button className="h-10 px-4" onClick={() => setSelection({ kind: "new-series" })}>
              <Plus className="size-4" />
              Nova série
            </Button>
          </>
        }
      />
      <div className="page-container flex max-w-[1600px] flex-col gap-5">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-5">
          <Kpi
            icon={FolderTree}
            label="Séries"
            value={derived.stats.series}
            hint={`${derived.stats.visibleSeries} visíveis`}
          />
          <Kpi
            icon={FileStack}
            label="Provas"
            value={derived.stats.exams}
            hint={`${derived.stats.orphans} sem série`}
          />
          <Kpi icon={Layers} label="Vínculos de questões" value={derived.stats.linked} />
          <Kpi
            icon={EyeOff}
            label="Séries ocultas"
            value={derived.stats.series - derived.stats.visibleSeries}
            hint="não aparecem aos alunos"
          />
          <Kpi
            icon={AlertTriangle}
            label="Provas incompletas"
            value={derived.stats.mismatched}
            hint="vinculadas ≠ total"
            tone={derived.stats.mismatched > 0 ? "warning" : undefined}
          />
        </dl>

        {error && (
          <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error instanceof Error ? error.message : "Erro ao carregar o catálogo."}
          </p>
        )}

        <div className="grid items-start gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <CatalogTree catalog={catalog} isLoading={isLoading} selection={selection} onSelect={setSelection} />

          <main className="min-w-0">
            {selection?.kind === "series" || selection?.kind === "new-series" ? (
              selection.kind === "series" && !selectedSeries ? (
                <DetailPlaceholder loading={isLoading} />
              ) : (
                <SeriesEditor
                  key={selectedSeries?.id ?? "new-series"}
                  series={selectedSeries}
                  exams={selectedSeries ? (derived.examsBySeries.get(selectedSeries.id) ?? []) : []}
                  linkableExams={(catalog?.exams ?? []).filter((exam) => exam.exam_series_id !== selectedSeries?.id)}
                  seriesTitleById={derived.seriesTitleById}
                  onChanged={refreshCatalog}
                  onSelectSeries={(id) => setSelection({ kind: "series", id })}
                  onSelectExam={(id) => setSelection({ kind: "exam", id })}
                  onNewExam={(seriesId) => setSelection({ kind: "new-exam", seriesId })}
                  onDeleted={() => setSelection(null)}
                />
              )
            ) : selection?.kind === "exam" || selection?.kind === "new-exam" ? (
              selection.kind === "exam" && !selectedExam ? (
                <DetailPlaceholder loading={isLoading} />
              ) : (
                <ExamEditor
                  key={selectedExam?.id ?? `new-exam-${selection.kind === "new-exam" ? selection.seriesId : ""}`}
                  exam={selectedExam}
                  initialSeriesId={selection.kind === "new-exam" ? selection.seriesId : null}
                  seriesList={catalog?.series ?? []}
                  allExams={catalog?.exams ?? []}
                  onChanged={refreshCatalog}
                  onSelectExam={(id) => setSelection({ kind: "exam", id })}
                  onSelectSeries={(id) => setSelection({ kind: "series", id })}
                  onDeleted={(seriesId) => setSelection(seriesId ? { kind: "series", id: seriesId } : null)}
                />
              )
            ) : (
              <DetailPlaceholder loading={false} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  hint?: string;
  tone?: "warning";
}) {
  return (
    <div className="bg-card px-4 py-3.5">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className={cn("size-3.5", tone === "warning" && "text-warning-strong")} />
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  );
}

function DetailPlaceholder({ loading }: { loading: boolean }) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 px-6 text-center">
      {loading ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : (
        <>
          <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary-soft-foreground">
            <FolderTree className="size-6" />
          </div>
          <h2 className="text-base font-semibold text-foreground">Selecione uma série ou prova</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Edite os dados, mova provas entre séries, adicione questões do banco, ajuste a numeração e publique quando
            estiver pronto.
          </p>
        </>
      )}
    </div>
  );
}
