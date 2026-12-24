import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, Library, Loader2, Search } from "lucide-react";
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
import { InstitutionList } from "@/constants/institutions";
import { cn } from "@/lib/utils";
import { getAllSubjects } from "@/utils/subjects";

import { linkQuestions, searchQuestions, type QuestionSearch } from "@/pages/admin/lib/api";
import { plainText, type ExamRow } from "@/pages/admin/lib/types";
import { useInstitutionOptions } from "@/pages/admin/lib/useInstitutionOptions";
import { Field } from "@/pages/admin/components/form";

const ALL = "__all__";
const SUBJECTS = getAllSubjects().map((subject) => subject.name);

type Props = {
  exam: ExamRow;
  linkedIds: Set<number>;
  nextNumber: number;
  onAdded: () => Promise<unknown>;
};

function useDebounced<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);
  return debounced;
}

export default function AddQuestionsDialog({ exam, linkedIds, nextNumber, onAdded }: Props) {
  const institutions = useInstitutionOptions();
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<QuestionSearch>({
    text: "",
    institution: exam.institution,
    year: exam.year ? String(exam.year) : null,
    subject: null,
  });
  const [picked, setPicked] = useState<number[]>([]);
  const [firstNumber, setFirstNumber] = useState(String(nextNumber));
  const [isAdding, setIsAdding] = useState(false);

  const debouncedFilters = useDebounced(filters);
  const { data: hits = [], isFetching } = useQuery({
    queryKey: ["admin", "question-search", debouncedFilters],
    queryFn: () => searchQuestions(debouncedFilters),
    enabled: open,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  function handleOpenChange(next: boolean) {
    if (isAdding) return;
    setOpen(next);
    if (next) {
      setPicked([]);
      setFirstNumber(String(nextNumber));
    }
  }

  const set = <K extends keyof QuestionSearch>(key: K, value: QuestionSearch[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  function toggle(id: number) {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  const selectable = hits.filter((hit) => !linkedIds.has(hit.id));
  const allPicked = selectable.length > 0 && selectable.every((hit) => picked.includes(hit.id));

  async function handleAdd() {
    const start = Number(firstNumber) || nextNumber;
    setIsAdding(true);
    try {
      await linkQuestions(exam.id, picked, start);
      await onAdded();
      toast.success(`${picked.length} questão(ões) adicionadas a partir do nº ${start}.`);
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao adicionar.");
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" size="sm" variant="outline">
            <Library className="size-4" />
            Adicionar do banco
          </Button>
        }
      />

      <DialogContent className="flex max-h-[90dvh] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Adicionar questões do banco</DialogTitle>
          <DialogDescription>
            Busque por trecho do enunciado ou cole IDs separados por vírgula (ex.: 1203, 1204).
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={filters.text}
              onChange={(event) => set("text", event.target.value)}
              placeholder="Enunciado ou IDs…"
              className="pl-9"
            />
          </div>
          <Select
            value={filters.institution ?? ALL}
            onValueChange={(value) => set("institution", value === ALL ? null : value)}
          >
            <SelectTrigger className="w-full" aria-label="Instituição">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas instituições</SelectItem>
              {institutions.map((item) => (
                <SelectItem key={item} value={item}>
                  {InstitutionList[item]?.label ?? item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            aria-label="Ano"
            inputMode="numeric"
            value={filters.year ?? ""}
            onChange={(event) => set("year", event.target.value.replace(/\D/g, "").slice(0, 4) || null)}
            placeholder="Ano"
          />
          <Select
            value={filters.subject ?? ALL}
            onValueChange={(value) => set("subject", value === ALL ? null : value)}
          >
            <SelectTrigger className="w-full" aria-label="Matéria">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas matérias</SelectItem>
              {SUBJECTS.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-border">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <Checkbox
              checked={allPicked}
              disabled={!selectable.length}
              onCheckedChange={() =>
                setPicked(allPicked ? [] : Array.from(new Set([...picked, ...selectable.map((hit) => hit.id)])))
              }
              aria-label="Selecionar todos os resultados"
            />
            <span className="flex-1">
              {hits.length} resultado{hits.length === 1 ? "" : "s"}
              {hits.length === 40 && " (mostrando os 40 mais recentes, refine a busca)"}
            </span>
            {isFetching && <Loader2 className="size-3.5 animate-spin" />}
          </div>

          <ul className="max-h-[46dvh] divide-y divide-border/60 overflow-y-auto">
            {hits.length === 0 && !isFetching && (
              <li className="px-4 py-12 text-center text-sm text-muted-foreground">Nenhuma questão encontrada.</li>
            )}
            {hits.map((hit) => {
              const isLinked = linkedIds.has(hit.id);
              const isPicked = picked.includes(hit.id);
              return (
                <li key={hit.id}>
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
                      <Checkbox checked={isPicked} onCheckedChange={() => toggle(hit.id)} className="mt-0.5" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm text-foreground">{plainText(hit.content)}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        #{hit.id} · {[hit.subject, hit.category, hit.institution, hit.year].filter(Boolean).join(" · ")}
                        {isLinked && " · já está nesta prova"}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <DialogFooter className="items-end gap-3 sm:justify-between">
          <Field label="Numerar a partir de" htmlFor="first-number" className="w-40">
            <Input
              id="first-number"
              inputMode="numeric"
              value={firstNumber}
              onChange={(event) => setFirstNumber(event.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isAdding}>
              Cancelar
            </Button>
            <Button onClick={handleAdd} disabled={!picked.length || isAdding}>
              {isAdding && <Loader2 className="size-4 animate-spin" />}
              Adicionar {picked.length || ""}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
