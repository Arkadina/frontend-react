import { type KeyboardEvent, memo, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Files,
  ListOrdered,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QuestionContainer } from "@/pages/questoes/components/QuestionContainer";
import { cn } from "@/lib/utils";

import {
  adminKeys,
  copyExamQuestions,
  fetchExamQuestions,
  unlinkQuestions,
  updateQuestionNumbers,
} from "@/pages/admin/lib/api";
import { plainText, type ExamRow, type LinkedQuestion } from "@/pages/admin/lib/types";
import AddQuestionsDialog from "@/pages/admin/components/AddQuestionsDialog";
import { examLabel } from "@/pages/admin/components/CatalogTree";
import CreateQuestionDialog from "@/pages/admin/components/CreateQuestionDialog";
import ImportFromExamDialog from "@/pages/admin/components/ImportFromExamDialog";
import { ConfirmDialog } from "@/pages/admin/components/form";

/** Preferência "abrir todas as questões", lembrada entre visitas. */
const EXPAND_ALL_KEY = "admin:expand-all-questions";

type Props = {
  exam: ExamRow;
  allExams: ExamRow[];
  onChanged: () => Promise<unknown>;
};

export function ExamQuestionsManager({ exam, allExams, onChanged }: Props) {
  const queryClient = useQueryClient();
  const queryKey = adminKeys.examQuestions(exam.id);
  const { data: rows = [], isLoading } = useQuery({ queryKey, queryFn: () => fetchExamQuestions(exam.id) });

  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [previewId, setPreviewId] = useState<number | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [isRenumbering, setIsRenumbering] = useState(false);
  // Com "abrir todas" ligado, todas as pré-visualizações ficam abertas; `collapsed` guarda as que foram fechadas à mão.
  const [expandAll, setExpandAll] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem(EXPAND_ALL_KEY) === "1",
  );
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());

  function toggleExpandAll() {
    const next = !expandAll;
    setExpandAll(next);
    setCollapsed(new Set());
    setPreviewId(null);
    window.localStorage.setItem(EXPAND_ALL_KEY, next ? "1" : "0");
  }

  function togglePreview(questionId: number) {
    if (expandAll) {
      setCollapsed((current) => {
        const next = new Set(current);
        if (next.has(questionId)) next.delete(questionId);
        else next.add(questionId);
        return next;
      });
      return;
    }
    setPreviewId((current) => (current === questionId ? null : questionId));
  }

  async function refresh() {
    await Promise.all([queryClient.invalidateQueries({ queryKey }), onChanged()]);
  }

  /* ---------- derived ---------- */

  const subjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const name = row.question.subject ?? "Sem matéria";
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const issues = useMemo(() => {
    const seen = new Map<number, number>();
    let unnumbered = 0;
    for (const row of rows) {
      if (row.exam_question_number == null) unnumbered++;
      else seen.set(row.exam_question_number, (seen.get(row.exam_question_number) ?? 0) + 1);
    }
    const duplicates = new Set(
      Array.from(seen.entries())
        .filter(([, count]) => count > 1)
        .map(([number]) => number),
    );
    const max = Math.max(0, ...Array.from(seen.keys()));
    const gaps: number[] = [];
    for (let number = 1; number <= max; number++) if (!seen.has(number)) gaps.push(number);
    return { duplicates, gaps, unnumbered };
  }, [rows]);

  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (subject && (row.question.subject ?? "Sem matéria") !== subject) return false;
      if (!term) return true;
      return (
        String(row.exam_question_number ?? "") === term ||
        String(row.question.id) === term ||
        [row.question.subject, row.question.category, row.question.sub_category, plainText(row.question.content, 2000)]
          .join(" ")
          .toLowerCase()
          .includes(term)
      );
    });
  }, [rows, search, subject]);

  const linkedIds = useMemo(() => new Set(rows.map((row) => row.question.id)), [rows]);
  const nextNumber = rows.reduce((max, row) => Math.max(max, row.exam_question_number ?? 0), 0) + 1;
  const allVisibleSelected = visibleRows.length > 0 && visibleRows.every((row) => selected.has(row.question.id));
  const hasIssues = issues.duplicates.size > 0 || issues.gaps.length > 0 || issues.unnumbered > 0;

  /* ---------- keyboard navigation (← →) between previewed questions ---------- */

  const scrollOnPreview = useRef(false);

  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], [role='slider'], [role='tablist']"))
        return;
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return;
      if (!visibleRows.length) return;

      const index = visibleRows.findIndex((row) => row.question.id === previewId);
      let nextIndex: number;
      if (index === -1) nextIndex = event.key === "ArrowRight" ? 0 : visibleRows.length - 1;
      else nextIndex = index + (event.key === "ArrowRight" ? 1 : -1);
      if (nextIndex < 0 || nextIndex >= visibleRows.length) return;

      event.preventDefault();
      scrollOnPreview.current = true;
      setPreviewId(visibleRows[nextIndex].question.id);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visibleRows, previewId]);

  useEffect(() => {
    if (!scrollOnPreview.current || previewId == null) return;
    scrollOnPreview.current = false;
    document.querySelector(`[data-question-id="${previewId}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [previewId]);

  /* ---------- actions ---------- */

  function toggle(questionId: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelected((current) => {
      const next = new Set(current);
      for (const row of visibleRows) {
        if (allVisibleSelected) next.delete(row.question.id);
        else next.add(row.question.id);
      }
      return next;
    });
  }

  async function changeNumber(row: LinkedQuestion, number: number | null) {
    if (number === row.exam_question_number) return;
    // Optimistic: the list re-sorts right away.
    queryClient.setQueryData<LinkedQuestion[]>(queryKey, (current = []) =>
      current
        .map((item) => (item.link_id === row.link_id ? { ...item, exam_question_number: number } : item))
        .sort(byNumber),
    );
    try {
      await updateQuestionNumbers([{ linkId: row.link_id, number }]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar o número.");
      await queryClient.invalidateQueries({ queryKey });
    }
  }

  async function renumber() {
    const updates = [...rows]
      .sort(byNumber)
      .map((row, index) => ({ linkId: row.link_id, number: index + 1, current: row.exam_question_number }))
      .filter((update) => update.number !== update.current);

    if (updates.length === 0) {
      toast.info("A numeração já está sequencial.");
      return;
    }

    setIsRenumbering(true);
    try {
      await updateQuestionNumbers(updates);
      await queryClient.invalidateQueries({ queryKey });
      toast.success(`${updates.length} questões renumeradas.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao renumerar.");
    } finally {
      setIsRenumbering(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filtrar por número, ID, matéria ou enunciado…"
              className="h-9 pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <AddQuestionsDialog exam={exam} linkedIds={linkedIds} nextNumber={nextNumber} onAdded={refresh} />
            <ImportFromExamDialog
              exam={exam}
              allExams={allExams}
              linkedIds={linkedIds}
              nextNumber={nextNumber}
              onAdded={refresh}
            />
            <CreateQuestionDialog
              examId={exam.id}
              year={exam.year ?? new Date().getFullYear()}
              institution={exam.institution}
              nextQuestionNumber={nextNumber}
              onCreated={refresh}
            />
            <Button type="button" size="sm" variant="outline" onClick={() => setCopyOpen(true)} disabled={!rows.length}>
              <Files className="size-4" />
              Copiar para…
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={renumber}
              disabled={!rows.length || isRenumbering}
            >
              {isRenumbering ? <Loader2 className="size-4 animate-spin" /> : <ListOrdered className="size-4" />}
              Renumerar
            </Button>
          </div>
        </div>

        {subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <SubjectChip label="Todas" count={rows.length} active={!subject} onClick={() => setSubject(null)} />
            {subjects.map(([name, count]) => (
              <SubjectChip
                key={name}
                label={name}
                count={count}
                active={subject === name}
                onClick={() => setSubject(subject === name ? null : name)}
              />
            ))}
          </div>
        )}

        {hasIssues && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2.5 text-xs text-foreground">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning-strong" />
            <div className="space-y-0.5">
              <p className="font-semibold">A numeração tem problemas</p>
              <p className="text-muted-foreground">
                {[
                  issues.duplicates.size > 0 && `repetidos: ${Array.from(issues.duplicates).join(", ")}`,
                  issues.gaps.length > 0 &&
                    `faltando: ${issues.gaps.slice(0, 12).join(", ")}${issues.gaps.length > 12 ? "…" : ""}`,
                  issues.unnumbered > 0 && `${issues.unnumbered} sem número`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                . Use <strong>Renumerar</strong> para corrigir de 1 a {rows.length}.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Selection bar */}
      {selected.size > 0 && (
        <div className="sticky top-2 z-10 flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft px-4 py-2.5">
          <span className="text-sm font-medium text-primary-soft-foreground">
            {selected.size} selecionada{selected.size === 1 ? "" : "s"}
          </span>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              <X className="size-4" />
              Limpar
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setCopyOpen(true)}>
              <Files className="size-4" />
              Copiar para…
            </Button>
            <Button type="button" size="sm" variant="destructive" onClick={() => setConfirmRemove(true)}>
              <Trash2 className="size-4" />
              Remover
            </Button>
          </div>
        </div>
      )}

      {/* List */}
      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center gap-3 border-b border-border/60 px-4 py-2.5 text-xs font-semibold text-muted-foreground">
          <Checkbox
            checked={allVisibleSelected}
            onCheckedChange={toggleAllVisible}
            aria-label="Selecionar todas as questões visíveis"
            disabled={!visibleRows.length}
          />
          <span className="w-14">Nº</span>
          <span className="w-8 text-center">Gab.</span>
          <span className="flex-1">Questão</span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={toggleExpandAll}
            disabled={!visibleRows.length}
            aria-pressed={expandAll}
            className="h-7 gap-1.5 px-2 text-xs font-medium normal-case tracking-normal"
          >
            {expandAll ? <ChevronsDownUp className="size-3.5" /> : <ChevronsUpDown className="size-3.5" />}
            {expandAll ? "Fechar todas" : "Abrir todas"}
          </Button>
          <span
            className="hidden normal-case tracking-normal sm:inline"
            title="Use as setas do teclado para navegar entre as questões"
          >
            <kbd className="rounded border border-border px-1 font-sans">←</kbd>{" "}
            <kbd className="rounded border border-border px-1 font-sans">→</kbd> navegar
          </span>
          <span>{visibleRows.length !== rows.length ? `${visibleRows.length} de ${rows.length}` : rows.length}</span>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : visibleRows.length === 0 ? (
          <p className="px-4 py-14 text-center text-sm text-muted-foreground">
            {rows.length === 0
              ? "Nenhuma questão vinculada. Adicione do banco ou crie uma nova."
              : "Nenhuma questão com esse filtro."}
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {visibleRows.map((row) => (
              <QuestionRow
                key={row.link_id}
                row={row}
                isSelected={selected.has(row.question.id)}
                isDuplicate={row.exam_question_number != null && issues.duplicates.has(row.exam_question_number)}
                isPreviewing={expandAll ? !collapsed.has(row.question.id) : previewId === row.question.id}
                isCurrent={previewId === row.question.id}
                onToggle={toggle}
                onPreview={togglePreview}
                onNumberChange={changeNumber}
              />
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={`Remover ${selected.size} questão(ões) da prova?`}
        confirmLabel="Remover"
        description="Só o vínculo com esta prova é removido. As questões continuam no banco."
        onConfirm={async () => {
          try {
            await unlinkQuestions(exam.id, Array.from(selected));
            setSelected(new Set());
            await refresh();
            toast.success("Questões removidas da prova.");
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Erro ao remover.");
          }
        }}
      />

      <CopyQuestionsDialog
        open={copyOpen}
        onOpenChange={setCopyOpen}
        exam={exam}
        targets={allExams.filter((item) => item.id !== exam.id)}
        questionIds={Array.from(selected)}
        totalCount={rows.length}
        onCopied={onChanged}
      />
    </div>
  );
}

function byNumber(a: LinkedQuestion, b: LinkedQuestion) {
  const an = a.exam_question_number ?? Number.MAX_SAFE_INTEGER;
  const bn = b.exam_question_number ?? Number.MAX_SAFE_INTEGER;
  return an - bn || a.link_id.localeCompare(b.link_id);
}

function SubjectChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
      )}
    >
      {label}
      <span className={cn("tabular-nums", active ? "text-white/80" : "text-muted-foreground/70")}>{count}</span>
    </button>
  );
}

/** Answer key (gabarito) of an objective question, as a letter: correct_answer is a 0-based index. */
function AnswerKeyBadge({ question }: { question: LinkedQuestion["question"] }) {
  if (question.type === "dissertative") {
    return (
      <span
        title="Dissertativa: sem gabarito"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground"
      >
        —
      </span>
    );
  }

  const index = question.correct_answer;
  const count = question.alternatives?.length ?? 0;
  const isValid = Number.isInteger(index) && index >= 0 && (count === 0 || index < count);

  return (
    <span
      title={isValid ? `Gabarito: ${String.fromCharCode(65 + index)}` : "Gabarito ausente ou inválido"}
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold",
        isValid
          ? "border-success/40 bg-success/10 text-success"
          : "border-destructive/40 bg-destructive/10 text-destructive",
      )}
    >
      {isValid ? String.fromCharCode(65 + index) : "?"}
    </span>
  );
}

const QuestionRow = memo(function QuestionRow({
  row,
  isSelected,
  isDuplicate,
  isPreviewing,
  isCurrent,
  onToggle,
  onPreview,
  onNumberChange,
}: {
  row: LinkedQuestion;
  isSelected: boolean;
  isDuplicate: boolean;
  isPreviewing: boolean;
  isCurrent: boolean;
  onToggle: (questionId: number) => void;
  onPreview: (questionId: number) => void;
  onNumberChange: (row: LinkedQuestion, number: number | null) => void;
}) {
  const { question } = row;
  const [draft, setDraft] = useState(String(row.exam_question_number ?? ""));
  const [lastNumber, setLastNumber] = useState(row.exam_question_number);

  // Keep the input in sync when the number changes from outside (e.g. Renumerar).
  if (lastNumber !== row.exam_question_number) {
    setLastNumber(row.exam_question_number);
    setDraft(String(row.exam_question_number ?? ""));
  }

  function commit() {
    const value = draft.trim() === "" ? null : Number(draft);
    if (value !== null && (!Number.isInteger(value) || value < 1)) {
      setDraft(String(row.exam_question_number ?? ""));
      return;
    }
    onNumberChange(row, value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") {
      setDraft(String(row.exam_question_number ?? ""));
      event.currentTarget.blur();
    }
  }

  return (
    <li
      data-question-id={question.id}
      className={cn("scroll-mt-16", isSelected && "bg-primary/5", isCurrent && "bg-primary/[0.03]")}
      style={{ contentVisibility: "auto", containIntrinsicSize: isPreviewing ? "auto 640px" : "auto 76px" }}
    >
      <div className="group flex items-start gap-3 px-4 py-3">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggle(question.id)}
          aria-label={`Selecionar questão ${row.exam_question_number ?? question.id}`}
          className="mt-2"
        />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
          onBlur={commit}
          onKeyDown={handleKeyDown}
          inputMode="numeric"
          aria-label="Número da questão na prova"
          title={isDuplicate ? "Número repetido" : "Número na prova"}
          className={cn(
            "h-8 w-14 shrink-0 rounded-lg border bg-background text-center text-sm font-semibold tabular-nums outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20",
            isDuplicate ? "border-warning text-warning-strong" : "border-border text-foreground",
          )}
        />
        <AnswerKeyBadge question={question} />
        <button type="button" onClick={() => onPreview(question.id)} className="min-w-0 flex-1 text-left">
          <p className="line-clamp-2 text-sm text-foreground">
            {plainText(question.content) || <span className="italic text-muted-foreground">Sem enunciado</span>}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/80">{question.subject ?? "Sem matéria"}</span>
            {question.category && <span>· {question.category}</span>}
            <span>· {question.type === "dissertative" ? "Dissertativa" : "Objetiva"}</span>
            <span className="tabular-nums">· #{question.id}</span>
          </p>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          onClick={() => onPreview(question.id)}
          aria-label={isPreviewing ? "Fechar pré-visualização" : "Pré-visualizar"}
          aria-expanded={isPreviewing}
        >
          {isPreviewing ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </div>
      {isPreviewing && (
        <div className="border-t border-border/60 bg-muted/30 p-3 sm:p-4">
          <QuestionContainer question={question} index={(row.exam_question_number ?? 1) - 1} />
        </div>
      )}
    </li>
  );
});

function CopyQuestionsDialog({
  open,
  onOpenChange,
  exam,
  targets,
  questionIds,
  totalCount,
  onCopied,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exam: ExamRow;
  targets: ExamRow[];
  questionIds: number[];
  totalCount: number;
  onCopied: () => Promise<unknown>;
}) {
  const [targetId, setTargetId] = useState("");
  const [isCopying, setIsCopying] = useState(false);
  const count = questionIds.length || totalCount;

  async function handleCopy() {
    if (!targetId) return;
    setIsCopying(true);
    try {
      const copied = await copyExamQuestions(exam.id, targetId, questionIds.length ? questionIds : undefined);
      await onCopied();
      if (copied === 0) toast.info("A prova de destino já tem essas questões.");
      else toast.success(`${copied} questão(ões) copiadas.`);
      onOpenChange(false);
      setTargetId("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao copiar.");
    } finally {
      setIsCopying(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isCopying && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Copiar {count} questão(ões)</DialogTitle>
          <DialogDescription>
            {questionIds.length ? "As selecionadas" : "Todas as questões"} de <strong>{examLabel(exam)}</strong> serão
            vinculadas também à prova escolhida, mantendo a numeração. As que já existirem lá são ignoradas.
          </DialogDescription>
        </DialogHeader>
        <Select value={targetId} onValueChange={(value) => setTargetId(value ?? "")}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Prova de destino" />
          </SelectTrigger>
          <SelectContent>
            {targets.map((target) => (
              <SelectItem key={target.id} value={target.id}>
                {target.title}
                {target.options?.length ? ` · ${target.options.join(", ")}` : ""}
                <span className="text-muted-foreground"> ({target.linked_questions})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isCopying}>
            Cancelar
          </Button>
          <Button onClick={handleCopy} disabled={!targetId || isCopying}>
            {isCopying && <Loader2 className="size-4 animate-spin" />}
            Copiar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
