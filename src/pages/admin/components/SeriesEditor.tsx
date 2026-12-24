import { type FormEvent, useMemo, useState } from "react";
import { ChevronRight, EyeOff, Link2, Lock, Plus, Trash2, Unlink } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAllSubjects } from "@/utils/subjects";

import { deleteSeries, saveSeries, setExamsSeries, syncSeriesToExams } from "@/pages/admin/lib/api";
import { EXAM_KINDS, emptySeries, type ExamRow, type SeriesInput, type SeriesRow } from "@/pages/admin/lib/types";
import { examLabel } from "@/pages/admin/components/CatalogTree";
import { CoverageBar } from "@/pages/admin/components/CoverageBar";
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

const SUBJECTS = getAllSubjects().map((subject) => subject.name);

type Props = {
  series: SeriesRow | null;
  exams: ExamRow[];
  /** Exams of other series or without series, offered in "Vincular prova existente". */
  linkableExams: ExamRow[];
  seriesTitleById: Map<string, string>;
  onChanged: () => Promise<unknown>;
  onSelectSeries: (id: string) => void;
  onSelectExam: (id: string) => void;
  onNewExam: (seriesId: string) => void;
  onDeleted: () => void;
};

function toInput(series: SeriesRow | null): SeriesInput {
  if (!series) return emptySeries();
  const { id: _id, created_at: _createdAt, ...input } = series;
  return { ...input, subjects: input.subjects ?? [] };
}

export function SeriesEditor({
  series,
  exams,
  linkableExams,
  seriesTitleById,
  onChanged,
  onSelectSeries,
  onSelectExam,
  onNewExam,
  onDeleted,
}: Props) {
  const initial = useMemo(() => toInput(series), [series]);
  const [form, setForm] = useState<SeriesInput>(initial);
  const [syncExams, setSyncExams] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [unlinkTarget, setUnlinkTarget] = useState<ExamRow | null>(null);
  const [linkExamId, setLinkExamId] = useState("");

  const isNew = !series;
  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);
  const totalLinked = exams.reduce((sum, exam) => sum + exam.linked_questions, 0);

  const set = <K extends keyof SeriesInput>(key: K, value: SeriesInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function handleSubmit(event?: FormEvent) {
    event?.preventDefault();

    if (!form.title?.trim() || !form.institution) {
      toast.error("Informe ao menos título e instituição.");
      return;
    }

    setIsSaving(true);
    try {
      const saved = await saveSeries(
        { ...form, title: form.title.trim(), stage: form.stage?.trim() || null },
        series?.id,
      );
      if (!isNew && syncExams && exams.length) await syncSeriesToExams(saved);
      await onChanged();
      toast.success(isNew ? "Série criada." : "Série salva.");
      if (isNew) onSelectSeries(saved.id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar a série.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLinkExam() {
    if (!series || !linkExamId) return;
    try {
      await setExamsSeries([linkExamId], series.id);
      await onChanged();
      setLinkExamId("");
      toast.success("Prova vinculada à série.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao vincular a prova.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-20">
      {/* Summary */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <InstitutionLogo institution={form.institution} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-muted-foreground">{isNew ? "Nova série" : "Série"}</p>
            <h2 className="truncate text-xl font-semibold tracking-tight text-foreground">
              {form.title?.trim() || "Sem título"}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <StatusPill tone={form.is_visible ? "good" : "muted"}>
                {form.is_visible ? "Visível" : "Oculta"}
              </StatusPill>
              {form.has_essay && <StatusPill tone="info">Com redação</StatusPill>}
              {!isNew && (
                <span className="text-xs text-muted-foreground">
                  {exams.length} prova{exams.length === 1 ? "" : "s"} · {totalLinked} questões vinculadas
                </span>
              )}
            </div>
          </div>
          {!isNew && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start text-muted-foreground hover:text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="size-4" />
              Excluir
            </Button>
          )}
        </div>
      </section>

      <FormSection title="Identificação" description="Como a série aparece na lista de simulados.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Título" htmlFor="series-title" className="sm:col-span-2 lg:col-span-4">
            <Input
              id="series-title"
              value={form.title ?? ""}
              onChange={(event) => set("title", event.target.value)}
              placeholder="Ex.: FUVEST 2025 — 1ª fase"
            />
          </Field>
          <Field label="Instituição">
            <InstitutionSelect value={form.institution} onChange={(value) => set("institution", value)} />
          </Field>
          <Field label="Ano" htmlFor="series-year">
            <Input
              id="series-year"
              type="number"
              min={1900}
              max={2100}
              value={form.year ?? ""}
              onChange={(event) => set("year", inputNumber(event.target.value))}
            />
          </Field>
          <Field label="Etapa" htmlFor="series-stage">
            <Input
              id="series-stage"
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

      <FormSection title="Matérias" description="Exibidas como badges no card do simulado.">
        <TagInput
          value={form.subjects ?? []}
          onChange={(value) => set("subjects", value)}
          suggestions={SUBJECTS}
          placeholder="Digite e pressione Enter"
        />
      </FormSection>

      <FormSection title="Publicação">
        <div className="grid gap-3 md:grid-cols-2">
          <ToggleRow
            label="Visível para os alunos"
            description="A série aparece em Simulados."
            checked={Boolean(form.is_visible)}
            onCheckedChange={(checked) => set("is_visible", checked)}
          />
          <ToggleRow
            label="Possui redação"
            description="Mostra o selo de redação no card."
            checked={Boolean(form.has_essay)}
            onCheckedChange={(checked) => set("has_essay", checked)}
          />
        </div>
        {!isNew && exams.length > 0 && (
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
            <Checkbox
              checked={syncExams}
              onCheckedChange={(checked) => setSyncExams(checked === true)}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium text-foreground">Sincronizar provas ao salvar</span>
              <span className="block text-xs text-muted-foreground">
                Copia instituição, ano, etapa, tipo e redação para as {exams.length} provas desta série.
              </span>
            </span>
          </label>
        )}
      </FormSection>

      {!isNew && series && (
        <FormSection
          title="Provas da série"
          description="Cada prova é uma opção do simulado e tem suas próprias questões."
          action={
            <Button type="button" size="sm" onClick={() => onNewExam(series.id)}>
              <Plus className="size-4" />
              Nova prova
            </Button>
          }
        >
          {exams.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              Nenhuma prova nesta série ainda.
            </p>
          ) : (
            <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70">
              {exams.map((exam) => (
                <li
                  key={exam.id}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                >
                  <button type="button" onClick={() => onSelectExam(exam.id)} className="min-w-0 flex-1 text-left">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">{examLabel(exam)}</span>
                      {exam.is_private && <Lock className="size-3 shrink-0 text-muted-foreground" />}
                      {!exam.is_visible && <EyeOff className="size-3 shrink-0 text-muted-foreground" />}
                    </span>
                    <span className="mt-1.5 flex items-center gap-3">
                      <CoverageBar
                        linked={exam.linked_questions}
                        expected={exam.total_questions ?? 0}
                        className="max-w-56"
                      />
                      <span className="text-xs text-muted-foreground">
                        {exam.duration_time ? `${exam.duration_time} min` : "Sem duração"}
                      </span>
                    </span>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                    title="Desvincular da série"
                    onClick={() => setUnlinkTarget(exam)}
                  >
                    <Unlink className="size-4" />
                  </Button>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </li>
              ))}
            </ul>
          )}

          {linkableExams.length > 0 && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Select value={linkExamId} onValueChange={(value) => setLinkExamId(value ?? "")}>
                <SelectTrigger className="w-full sm:flex-1">
                  <SelectValue placeholder="Vincular prova existente…" />
                </SelectTrigger>
                <SelectContent>
                  {linkableExams.map((exam) => (
                    <SelectItem key={exam.id} value={exam.id}>
                      {exam.title}
                      {exam.options?.length ? ` · ${exam.options.join(", ")}` : ""}
                      <span className="text-muted-foreground">
                        {" "}
                        —{" "}
                        {exam.exam_series_id
                          ? (seriesTitleById.get(exam.exam_series_id) ?? "outra série")
                          : "sem série"}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" disabled={!linkExamId} onClick={handleLinkExam}>
                <Link2 className="size-4" />
                Vincular
              </Button>
            </div>
          )}
        </FormSection>
      )}

      <SaveBar
        visible={isNew || isDirty}
        isSaving={isSaving}
        label={isNew ? "Criar série" : "Salvar série"}
        onDiscard={isNew ? undefined : () => setForm(initial)}
      />

      {series && (
        <>
          <ConfirmDialog
            open={confirmDelete}
            onOpenChange={setConfirmDelete}
            title="Excluir série?"
            confirmLabel="Excluir série"
            description={
              exams.length > 0 ? (
                <>
                  As {exams.length} provas desta série <strong>não serão excluídas</strong>: elas ficam em “Provas sem
                  série”.
                </>
              ) : (
                "Essa ação não pode ser desfeita."
              )
            }
            onConfirm={async () => {
              try {
                if (exams.length)
                  await setExamsSeries(
                    exams.map((exam) => exam.id),
                    null,
                  );
                await deleteSeries(series.id);
                await onChanged();
                toast.success("Série excluída.");
                onDeleted();
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Erro ao excluir.");
              }
            }}
          />
          <ConfirmDialog
            open={Boolean(unlinkTarget)}
            onOpenChange={(open) => !open && setUnlinkTarget(null)}
            title="Desvincular prova?"
            confirmLabel="Desvincular"
            description={
              <>
                <strong>{unlinkTarget ? examLabel(unlinkTarget) : ""}</strong> sai desta série e vai para “Provas sem
                série”. As questões continuam vinculadas à prova.
              </>
            }
            onConfirm={async () => {
              if (!unlinkTarget) return;
              try {
                await setExamsSeries([unlinkTarget.id], null);
                await onChanged();
                toast.success("Prova desvinculada.");
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Erro ao desvincular.");
              }
            }}
          />
        </>
      )}
    </form>
  );
}
