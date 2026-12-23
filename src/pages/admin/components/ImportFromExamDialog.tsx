import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Loader2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { adminKeys, fetchExamQuestions, linkNumberedQuestions } from "@/pages/admin/lib/api";
import { plainText, type ExamRow } from "@/pages/admin/lib/types";
import { Field } from "@/pages/admin/components/form";

type NumberingMode = "keep" | "sequential";

type Props = {
  exam: ExamRow;
  allExams: ExamRow[];
  linkedIds: Set<number>;
  nextNumber: number;
  onAdded: () => Promise<unknown>;
};

/** Copies questions of another exam into this one, in the order they have there. */
export default function ImportFromExamDialog({ exam, allExams, linkedIds, nextNumber, onAdded }: Props) {
  const [open, setOpen] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const [mode, setMode] = useState<NumberingMode>("keep");
  const [firstNumber, setFirstNumber] = useState(String(nextNumber));
  const [isAdding, setIsAdding] = useState(false);

  const sources = useMemo(
    () => allExams.filter((item) => item.id !== exam.id && item.linked_questions > 0),
    [allExams, exam.id],
  );

  const { data: sourceRows = [], isLoading } = useQuery({
    queryKey: adminKeys.examQuestions(sourceId),
    queryFn: () => fetchExamQuestions(sourceId),
    enabled: open && !!sourceId,
  });

  const available = sourceRows.filter((row) => !linkedIds.has(row.question.id));
  const picked = available.filter((row) => !excluded.has(row.question.id));
  const allPicked = available.length > 0 && picked.length === available.length;

  function handleOpenChange(next: boolean) {
    if (isAdding) return;
    setOpen(next);
    if (next) {
      setSourceId("");
      setExcluded(new Set());
      // An empty exam can take the source numbering as is; otherwise append after the last number.
      setMode(linkedIds.size === 0 ? "keep" : "sequential");
      setFirstNumber(String(nextNumber));
    }
  }

  function toggle(questionId: number) {
    setExcluded((current) => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  async function handleAdd() {
    const start = Number(firstNumber) || nextNumber;
    const links = picked.map((row, index) => ({
      questionId: row.question.id,
      number: mode === "keep" ? row.exam_question_number : start + index,
    }));

    setIsAdding(true);
    try {
      await linkNumberedQuestions(exam.id, links);
      await onAdded();
      toast.success(`${links.length} questão(ões) copiadas.`);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao copiar.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" size="sm" variant="outline" disabled={!sources.length}>
            <Copy className="size-4" />
            Copiar de outra prova
          </Button>
        }
      />

      <DialogContent className="flex max-h-[90dvh] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Copiar questões de outra prova</DialogTitle>
          <DialogDescription>
            As questões são vinculadas a esta prova na mesma ordem da prova de origem. As que já estão aqui são
            ignoradas.
          </DialogDescription>
        </DialogHeader>

        <Select
          value={sourceId}
          onValueChange={(value) => {
            setSourceId(value ?? "");
            setExcluded(new Set());
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Prova de origem" />
          </SelectTrigger>
          <SelectContent>
            {sources.map((source) => (
              <SelectItem key={source.id} value={source.id}>
                {source.title}
                {source.options?.length ? ` · ${source.options.join(", ")}` : ""}
                <span className="text-muted-foreground"> ({source.linked_questions})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {sourceId && (
          <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-border">
            <div className="flex items-center gap-3 border-b border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <Checkbox
                checked={allPicked}
                disabled={!available.length}
                onCheckedChange={() =>
                  setExcluded(allPicked ? new Set(available.map((row) => row.question.id)) : new Set())
                }
                aria-label="Selecionar todas"
              />
              <span className="flex-1">
                {picked.length} de {available.length} selecionada{available.length === 1 ? "" : "s"}
                {sourceRows.length > available.length && ` · ${sourceRows.length - available.length} já nesta prova`}
              </span>
            </div>

            <ul className="max-h-[46dvh] divide-y divide-border/60 overflow-y-auto">
              {isLoading &&
                Array.from({ length: 4 }).map((_, index) => (
                  <li key={index} className="p-3">
                    <Skeleton className="h-10 rounded-lg" />
                  </li>
                ))}
              {!isLoading && sourceRows.length === 0 && (
                <li className="px-4 py-12 text-center text-sm text-muted-foreground">Essa prova não tem questões.</li>
              )}
              {sourceRows.map((row) => {
                const isLinked = linkedIds.has(row.question.id);
                const isPicked = !isLinked && !excluded.has(row.question.id);
                return (
                  <li key={row.link_id}>
                    <label
                      className={cn(
                        "flex items-start gap-3 px-3 py-2.5 transition-colors",
                        isLinked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-muted/50",
                        isPicked && "bg-primary/5",
                      )}
                    >
                      {isLinked ? (
                        <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label="Já vinculada" />
                      ) : (
                        <Checkbox
                          checked={isPicked}
                          onCheckedChange={() => toggle(row.question.id)}
                          className="mt-0.5"
                        />
                      )}
                      <span className="w-8 shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {row.exam_question_number ?? "—"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm text-foreground">{plainText(row.question.content)}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          #{row.question.id} · {row.question.subject ?? "Sem matéria"}
                          {isLinked && " · já está nesta prova"}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <DialogFooter className="items-end gap-3 sm:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Numeração" htmlFor="import-numbering" className="w-56">
              <Select value={mode} onValueChange={(value) => setMode(value as NumberingMode)}>
                <SelectTrigger id="import-numbering" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="keep">Manter a da prova de origem</SelectItem>
                  <SelectItem value="sequential">Sequencial a partir de…</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {mode === "sequential" && (
              <Field label="Começar em" htmlFor="import-first-number" className="w-28">
                <Input
                  id="import-first-number"
                  inputMode="numeric"
                  value={firstNumber}
                  onChange={(event) => setFirstNumber(event.target.value.replace(/\D/g, ""))}
                />
              </Field>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isAdding}>
              Cancelar
            </Button>
            <Button onClick={handleAdd} disabled={!picked.length || isAdding}>
              {isAdding && <Loader2 className="size-4 animate-spin" />}
              Copiar {picked.length || ""}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
