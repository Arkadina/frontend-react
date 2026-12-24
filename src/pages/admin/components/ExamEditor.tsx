import { type FormEvent, useMemo, useState } from "react";
import { ChevronRight, Copy, Download, ListChecks, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { deleteExam, saveExam } from "@/pages/admin/lib/api";
import { EXAM_KINDS, emptyExam, type ExamInput, type ExamRow, type SeriesRow } from "@/pages/admin/lib/types";
import { examLabel } from "@/pages/admin/components/CatalogTree";
import { CoverageBar } from "@/pages/admin/components/CoverageBar";
import { ExamFilesSection } from "@/pages/admin/components/ExamFilesSection";
import { ExamQuestionsManager } from "@/pages/admin/components/ExamQuestionsManager";
import {
  ConfirmDialog,
  Field,
  FormSection,
  InstitutionLogo,
  StatusPill,
  TagInput,
  ToggleRow,
  inputNumber,
} from "@/pages/admin/components/form";
import { InstitutionSelect } from "@/pages/admin/components/InstitutionSelect";
import { SaveBar } from "@/pages/admin/components/SaveBar";
import PopulateQuestions from "@/pages/admin/components/PopulateQuestions";

const NO_SERIES = "__none__";
const EXAM_FORM_ID = "exam-editor-form";

type Tab = "data" | "questions";

type Props = {
  exam: ExamRow | null;
  /** For a new exam: the series it starts in. */
  initialSeriesId: string | null;
  seriesList: SeriesRow[];
  allExams: ExamRow[];
  onChanged: () => Promise<unknown>;
  onSelectExam: (id: string) => void;
  onSelectSeries: (id: string) => void;
  onDeleted: (seriesId: string | null) => void;
};

function toInput(exam: ExamRow | null, series: SeriesRow | null): ExamInput {
  if (!exam) return emptyExam(series);
  const { id: _id, created_at: _createdAt, linked_questions: _linked, ...input } = exam;
  return { ...input, options: input.options ?? [] };
}

export function ExamEditor({
  exam,
  initialSeriesId,
  seriesList,
  allExams,
  onChanged,
  onSelectExam,
  onSelectSeries,
  onDeleted,
}: Props) {
  const seriesById = useMemo(() => new Map(seriesList.map((series) => [series.id, series])), [seriesList]);
  const initial = useMemo(
    () => toInput(exam, seriesById.get(initialSeriesId ?? "") ?? null),
    // Only rebuild when the exam row itself changes, not when the series list refetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exam],
  );

  const [form, setForm] = useState<ExamInput>(initial);
  const [tab, setTab] = useState<Tab>("data");
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isNew = !exam;
  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);
  const series = form.exam_series_id ? (seriesById.get(form.exam_series_id) ?? null) : null;

  const set = <K extends keyof ExamInput>(key: K, value: ExamInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function inheritFromSeries() {
    if (!series) return;
    setForm((current) => ({
      ...current,
      title: current.title.trim() ? current.title : (series.title ?? ""),
      institution: series.institution,
      year: series.year,
      stage: series.stage,
      type: series.type,
      has_essay: series.has_essay,
    }));
    toast.info("Dados copiados da série. Salve para aplicar.");
  }

  async function handleSubmit(event?: FormEvent) {
    event?.preventDefault();

    if (!form.title.trim()) {
      toast.error("Informe o título da prova.");
      setTab("data");
      return;
    }

    setIsSaving(true);
    try {
      const id = await saveExam({ ...form, title: form.title.trim(), stage: form.stage?.trim() || null }, exam?.id);
      await onChanged();
      if (isNew) toast.success("Prova criada.");
      if (isNew) onSelectExam(id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar a prova.");
    } finally {
      setIsSaving(false);
    }
  }

  async function copyId() {
    if (!exam) return;
    await navigator.clipboard.writeText(exam.id);
    toast.success("ID copiado.");
  }

  return (
    <div className="space-y-4 pb-20">
      {/* Breadcrumb */}
      <nav aria-label="Caminho" className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
        {series ? (
          <button
            type="button"
            onClick={() => onSelectSeries(series.id)}
            className="truncate rounded px-1 hover:text-foreground hover:underline"
          >
            {series.title || "Série sem título"}
          </button>
        ) : (
          <span className="px-1">Sem série</span>
        )}
        <ChevronRight className="size-3 shrink-0" />
        <span className="truncate px-1 font-medium text-foreground">{exam ? examLabel(exam) : "Nova prova"}</span>
      </nav>

      {/* Summary */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <InstitutionLogo institution={form.institution} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted-foreground">{isNew ? "Nova prova" : "Prova"}</p>
            <h2 className="truncate text-xl font-semibold tracking-tight text-foreground">
              {form.title.trim() || "Sem título"}
              {form.options?.length ? (
                <span className="font-normal text-muted-foreground"> · {form.options.join(", ")}</span>
              ) : null}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StatusPill tone={form.is_visible ? "good" : "muted"}>
                {form.is_visible ? "Visível" : "Oculta"}
              </StatusPill>
              <StatusPill tone={form.is_reviewed ? "good" : "warning"}>
                {form.is_reviewed ? "Revisada" : "Não revisada"}
              </StatusPill>
              {form.is_private && <StatusPill tone="warning">Privada</StatusPill>}
              {form.has_essay && <StatusPill tone="info">Com redação</StatusPill>}
              {form.duration_time ? (
                <span className="text-xs text-muted-foreground">{form.duration_time} min</span>
              ) : null}
            </div>
          </div>
          {exam && (
            <div className="flex gap-1 self-start">
              <Button type="button" variant="ghost" size="sm" onClick={copyId} className="text-muted-foreground">
                <Copy className="size-4" />
                ID
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="size-4" />
                Excluir
              </Button>
            </div>
          )}
        </div>
        {exam && (
          <div className="mt-4 border-t border-border/60 pt-4">
            <CoverageBar linked={exam.linked_questions} expected={form.total_questions ?? 0} />
          </div>
        )}
      </section>

      {/* Tabs */}
      {exam && (
        <div role="tablist" aria-label="Seções da prova" className="flex gap-1 border-b border-border">
          {(
            [
              { value: "data", label: "Dados", icon: Settings2 },
              { value: "questions", label: `Questões (${exam.linked_questions})`, icon: ListChecks },
            ] as const
          ).map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                tab === value
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      )}

      {exam && tab === "questions" ? (
        <ExamQuestionsManager exam={exam} allExams={allExams} onChanged={onChanged} />
      ) : (
        <form id={EXAM_FORM_ID} onSubmit={handleSubmit} className="space-y-4">
          <FormSection
            title="Vínculo"
            description="A série é o simulado que o aluno vê; a prova é uma das opções dele."
            action={
              series ? (
                <Button type="button" variant="secondary" size="sm" onClick={inheritFromSeries}>
                  <Download className="size-4 mr-1" />
                  Herdar da série
                </Button>
              ) : undefined
            }
          >
            <Field label="Série">
              <Select
                value={form.exam_series_id ?? NO_SERIES}
                onValueChange={(value) => set("exam_series_id", value === NO_SERIES ? null : value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_SERIES}>Sem série</SelectItem>
                  {seriesList.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.title || "Série sem título"}
                      <span className="text-muted-foreground">
                        {" "}
                        · {[item.institution, item.year, item.stage].filter(Boolean).join(" · ")}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </FormSection>

          <FormSection title="Identificação">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Título" htmlFor="exam-title" className="sm:col-span-2 lg:col-span-4">
                <Input
                  id="exam-title"
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder="Ex.: FUVEST 2025"
                />
              </Field>
              <Field
                label="Opções"
                hint="O que diferencia esta prova das outras da série (ex.: área, caderno, dia)."
                className="sm:col-span-2 lg:col-span-4"
              >
                <TagInput
                  value={form.options ?? []}
                  onChange={(value) => set("options", value)}
                  placeholder="Ex.: Ciências Biológicas"
                />
              </Field>
              <Field label="Instituição">
                <InstitutionSelect value={form.institution} onChange={(value) => set("institution", value)} />
              </Field>
              <Field label="Ano" htmlFor="exam-year">
                <Input
                  id="exam-year"
                  type="number"
                  min={1900}
                  max={2100}
                  value={form.year ?? ""}
                  onChange={(event) => set("year", inputNumber(event.target.value))}
                />
              </Field>
              <Field label="Etapa" htmlFor="exam-stage">
                <Input
                  id="exam-stage"
                  value={form.stage ?? ""}
                  onChange={(event) => set("stage", event.target.value)}
                  placeholder="Ex.: 1ª fase"
                />
              </Field>
              <Field label="Tipo">
                <Select value={form.type ?? ""} onValueChange={(value) => set("type", value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXAM_KINDS.map((kind) => (
                      <SelectItem key={kind} value={kind}>
                        {kind}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </FormSection>

          <FormSection title="Aplicação">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Duração (minutos)" htmlFor="exam-duration">
                <Input
                  id="exam-duration"
                  type="number"
                  min={1}
                  value={form.duration_time ?? ""}
                  onChange={(event) => set("duration_time", inputNumber(event.target.value))}
                  placeholder="Ex.: 300"
                />
              </Field>
              <Field
                label="Total de questões"
                htmlFor="exam-total"
                hint={exam ? `${exam.linked_questions} vinculadas hoje.` : undefined}
              >
                <div className="flex gap-2">
                  <Input
                    id="exam-total"
                    type="number"
                    min={0}
                    value={form.total_questions ?? ""}
                    onChange={(event) => set("total_questions", inputNumber(event.target.value))}
                    placeholder="Ex.: 90"
                  />
                  {exam && exam.linked_questions !== (form.total_questions ?? 0) && (
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0"
                      onClick={() => set("total_questions", exam.linked_questions)}
                    >
                      Usar {exam.linked_questions}
                    </Button>
                  )}
                </div>
              </Field>
            </div>
          </FormSection>

          <FormSection title="Publicação">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <ToggleRow
                label="Revisada"
                description="Questões conferidas."
                checked={Boolean(form.is_reviewed)}
                onCheckedChange={(checked) => set("is_reviewed", checked)}
              />
              <ToggleRow
                label="Visível"
                description="Aparece para os alunos."
                checked={Boolean(form.is_visible)}
                onCheckedChange={(checked) => set("is_visible", checked)}
              />
              <ToggleRow
                label="Privada"
                description="Restrita a assinantes."
                checked={Boolean(form.is_private)}
                onCheckedChange={(checked) => set("is_private", checked)}
              />
              <ToggleRow
                label="Redação"
                description="A prova inclui redação."
                checked={Boolean(form.has_essay)}
                onCheckedChange={(checked) => set("has_essay", checked)}
              />
            </div>
          </FormSection>

          {/* Files upload on their own, outside the form's save flow; a new exam needs an id first. */}
          {exam ? (
            <ExamFilesSection examId={exam.id} />
          ) : (
            <p className="rounded-xl border border-dashed border-border px-5 py-4 text-xs text-muted-foreground">
              Crie a prova para poder enviar o PDF da prova e o gabarito.
            </p>
          )}
        </form>
      )}

      {exam && tab === "data" && <PopulateQuestions exam={exam} onDone={onChanged} />}
      {/* Outside the form so it stays on screen over PopulateQuestions: `form` links its submit button. */}
      <SaveBar
        form={EXAM_FORM_ID}
        // The form only exists on the data tab; elsewhere the button would submit nothing.
        visible={(isNew || isDirty) && !(exam && tab === "questions")}
        isSaving={isSaving}
        label={isNew ? "Criar prova" : "Salvar prova"}
        onDiscard={isNew ? undefined : () => setForm(initial)}
      />

      {exam && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Excluir prova?"
          confirmLabel="Excluir prova"
          description={
            <>
              Remove a prova e os {exam.linked_questions} vínculos com questões. As questões continuam no banco. Se
              algum aluno já fez a prova, a exclusão é bloqueada: nesse caso, oculte-a.
            </>
          }
          onConfirm={async () => {
            try {
              await deleteExam(exam.id);
              await onChanged();
              toast.success("Prova excluída.");
              onDeleted(exam.exam_series_id);
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Erro ao excluir.");
            }
          }}
        />
      )}
    </div>
  );
}
