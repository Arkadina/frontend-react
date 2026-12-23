import { usePlansDialog } from "@/stores/plansDialog";
import { useEffect, useMemo, useState, type ComponentType, type ReactElement, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BookOpen,
  Briefcase,
  Check,
  ClipboardList,
  FolderPlus,
  ListPlus,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { showPlanLimitToast } from "@/hooks/user/usePlanUsage";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { TagSelector } from "@/components/shared/TagSelector";
import { useQuestionFilterOptions } from "@/hooks/useQuestionFilterOptions";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { fetchQuestions, type Filter as FilterType } from "@/utils/fetchQuestions";
import { QUESTION_FIELD_FILTERS } from "@/utils/questionFilterFields";
import { createClient } from "@/utils/supabase/client";

import DialogUserFilters from "@/pages/questoes/components/filters/DialogUserFilters";
import FilterDropdown, { DROPDOWN_TRIGGER_CLASS } from "@/pages/questoes/components/filters/FilterDropdown";
import {
  defaultFilter,
  difficulties,
  origins,
  QUESTION_STATUS,
  setFilterField,
} from "@/pages/questoes/components/filters/filterOptions";
import QuestionsFiltersBadge from "@/pages/questoes/components/filters/QuestionsFiltersBadge";
import QuestionSubjectCategoryFilter from "@/pages/questoes/components/filters/QuestionSubjectCategoryFilter";

const MAX_QUESTIONS = 100;
const MAX_LISTS = 5;
const QUANTITY_PRESETS = [10, 20, 30, 50, 100];

const STEPS = [
  { number: 1, title: "Filtros", description: "Quais questões entram" },
  { number: 2, title: "Quantidade", description: "Quantas questões" },
  { number: 3, title: "Destino", description: "Onde salvar" },
] as const;

type Step = 1 | 2 | 3;
type Destination = "new-list" | "existing-list";
type Tag = { value: string; label: string };
type UserList = { id: string; name: string; tag: string | null };

function countActiveFilters(filter: FilterType) {
  return Object.values(filter).reduce<number>((total, value) => {
    if (Array.isArray(value)) return total + value.length;
    if (value === true || (typeof value === "string" && value)) return total + 1;
    return total;
  }, 0);
}

type GenerateListDialogProps = {
  children: ReactElement;
  /** Filtros já escolhidos na página: a lista começa com eles. */
  initialFilter?: FilterType;
};

function GenerateListDialog({ children, initialFilter = defaultFilter }: GenerateListDialogProps) {
  const supabase = useMemo(() => createClient(), []);
  const navigate = useNavigate();
  const user = useUserStore((state) => state.user);
  const { options: fieldOptions, isLoading: optionsLoading } = useQuestionFilterOptions();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [filter, setFilter] = useState<FilterType>(defaultFilter);
  const [quantity, setQuantity] = useState(0);
  const [destination, setDestination] = useState<Destination>("new-list");
  const [listName, setListName] = useState("");
  const [listTag, setListTag] = useState<Tag | null>(null);
  const [selectedLists, setSelectedLists] = useState<string[]>([]);
  const [listSearch, setListSearch] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  /* ---------- data ---------- */

  const countQuery = useQuery({
    queryKey: ["generate-list-count", filter],
    queryFn: async () => {
      const { count } = await fetchQuestions({ supabase, page: 1, onlyCount: true, ...filter });
      return count ?? 0;
    },
    enabled: open && step >= 2,
    staleTime: 60_000,
  });

  const listsQuery = useQuery({
    queryKey: ["user-lists-for-generate", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lists")
        .select("id, name, tag")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as UserList[];
    },
    enabled: open && step === 3 && Boolean(user),
  });

  useEffect(() => {
    if (listsQuery.error) toast.error("Erro ao buscar as suas listas.");
  }, [listsQuery.error]);

  const available = countQuery.data ?? 0;
  const maxQuantity = Math.min(available, MAX_QUESTIONS);
  const activeFilters = countActiveFilters(filter);

  // When the available count changes, keep the chosen quantity inside the new limit.
  const [lastAvailable, setLastAvailable] = useState<number | null>(null);
  if (countQuery.data !== undefined && countQuery.data !== lastAvailable) {
    setLastAvailable(countQuery.data);
    const max = Math.min(countQuery.data, MAX_QUESTIONS);
    if (quantity === 0 || quantity > max) setQuantity(Math.min(20, max));
  }

  const filteredLists = useMemo(() => {
    const term = listSearch.trim().toLowerCase();
    const lists = listsQuery.data ?? [];
    return term ? lists.filter((list) => `${list.name} ${list.tag ?? ""}`.toLowerCase().includes(term)) : lists;
  }, [listsQuery.data, listSearch]);

  /* ---------- handlers ---------- */

  const handleOnChangeFilter = <Key extends keyof FilterType>(key: Key, value: FilterType[Key]) =>
    setFilter((current) => setFilterField(current, key, value));

  function handleClearFilters() {
    setFilter(defaultFilter);
    setQuantity(0);
  }

  function handleOpenChange(next: boolean) {
    if (isGenerating) return;
    setOpen(next);
    setStep(1);
    if (next) setFilter({ ...initialFilter, onlyCount: undefined });
  }

  function toggleList(id: string) {
    setSelectedLists((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= MAX_LISTS) {
        toast.error(`Você pode escolher no máximo ${MAX_LISTS} listas.`);
        return current;
      }
      return [...current, id];
    });
  }

  function canLeaveStep(current: Step) {
    if (current === 2) {
      if (countQuery.isFetching) return false;
      if (available === 0) {
        toast.error("Nenhuma questão encontrada com esses filtros.");
        return false;
      }
      if (quantity < 1 || quantity > maxQuantity) {
        toast.error(`Escolha entre 1 e ${maxQuantity} questões.`);
        return false;
      }
    }
    return true;
  }

  function goTo(target: Step) {
    if (target > step && !canLeaveStep(step)) return;
    setStep(target);
  }

  const destinationReady = destination === "new-list" ? listName.trim().length > 0 : selectedLists.length > 0;

  async function handleGenerateList() {
    if (!destinationReady) return;

    setIsGenerating(true);

    const isNew = destination === "new-list";
    const { data, error } = await supabase.functions.invoke(
      isNew ? "generate-user-list" : "generate-user-existing-list",
      {
        body: {
          list: isNew ? { name: listName.trim(), tag: listTag?.value } : { ids: selectedLists },
          quantity,
          filter,
        },
      },
    );

    setIsGenerating(false);

    if (error) {
      let code: string | undefined;
      if (error instanceof FunctionsHttpError) {
        code = await error.context
          .json()
          .then((body: { error?: string }) => body.error)
          .catch(() => undefined);
      }
      if (code === "list_limit") {
        showPlanLimitToast("list", undefined, () => {
          setOpen(false);
          usePlansDialog.getState().openPlans("plans");
        });
        return;
      }
      toast.error("Não foi possível gerar a lista.");
      return;
    }

    if (isNew && data?.list_id) {
      toast.success("Lista gerada com sucesso.");
      setOpen(false);
      navigate(`/listas/${data.list_id}`);
      return;
    }

    if (!isNew) {
      toast.success(`Questões adicionadas a ${selectedLists.length} lista(s).`);
      setOpen(false);
      setStep(1);
      setSelectedLists([]);
    }
  }

  /* ---------- render ---------- */

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={children} />

      <DialogContent className="flex h-[min(92dvh,780px)] w-[calc(100%-1rem)] max-w-none flex-col gap-0 overflow-hidden [--dialog-p:0px] sm:max-w-5xl bg-background text-foreground md:flex-row [&>button]:hidden">
        {/* ============ RAIL (desktop) ============ */}
        <aside className="hidden w-[272px] shrink-0 flex-col border-r border-border bg-card md:flex">
          <div className="flex items-center gap-3 border-b border-border px-5 py-[18px]">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ListPlus className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold text-foreground">Gerar lista</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Monte uma lista sob medida
              </DialogDescription>
            </div>
          </div>

          <nav aria-label="Etapas" className="px-3 py-4">
            <ol className="space-y-1">
              {STEPS.map((item) => (
                <StepItem
                  key={item.number}
                  {...item}
                  state={step === item.number ? "active" : step > item.number ? "done" : "todo"}
                  onClick={() => goTo(item.number)}
                />
              ))}
            </ol>
          </nav>

          <div className="mt-auto space-y-3 border-t border-border p-4">
            <p className="text-xs font-semibold text-muted-foreground/80">Resumo</p>
            <SummaryRow label="Filtros ativos" value={activeFilters ? String(activeFilters) : "Nenhum"} />
            <SummaryRow
              label="Disponíveis"
              value={
                step === 1 ? (
                  "—"
                ) : countQuery.isFetching ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  available.toLocaleString("pt-BR")
                )
              }
            />
            <SummaryRow label="Na lista" value={step >= 2 && quantity ? String(quantity) : "—"} />
          </div>
        </aside>

        {/* ============ MAIN ============ */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between gap-3 border-border bg-card px-5 py-4 sm:px-6 md:border-b">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary-soft-foreground">
                Etapa {step} de {STEPS.length}
              </p>
              <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">
                {step === 1 && "Escolha os filtros"}
                {step === 2 && "Quantas questões?"}
                {step === 3 && "Onde salvar?"}
              </h2>
            </div>
            <DialogClose className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <span className="sr-only">Fechar</span>
              <X className="size-4" />
            </DialogClose>
          </header>

          {/* Mobile progress */}
          <div className="flex shrink-0 gap-1.5 border-b border-border bg-card px-5 pb-3 md:hidden" aria-hidden>
            {STEPS.map((item) => (
              <span
                key={item.number}
                className={cn("h-1 flex-1 rounded-full", step >= item.number ? "bg-primary" : "bg-muted")}
              />
            ))}
          </div>

          {/* Content */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {step === 1 && (
              <div className="space-y-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">Sem filtros, a lista usa todo o banco de questões.</p>
                  <DialogUserFilters
                    filter={filter}
                    onChangeFilter={setFilter}
                    actionClassName="flex h-8 items-center gap-2 text-sm font-medium text-foreground/75 transition-colors hover:text-primary-soft-foreground"
                  />
                </div>

                <Section icon={BookOpen} title="Conteúdo">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FieldBlock label="Disciplina e assunto" className="sm:col-span-2">
                      <QuestionSubjectCategoryFilter
                        subjects={fieldOptions.subjects}
                        loading={optionsLoading}
                        filter={filter}
                        onChangeFilter={setFilter}
                        placeholder="Todas"
                        triggerClassName={DROPDOWN_TRIGGER_CLASS}
                      />
                    </FieldBlock>
                    <FieldBlock label="Instituição">
                      <FilterDropdown
                        placeholder="Todas"
                        options={fieldOptions.institution}
                        loading={optionsLoading}
                        value={filter.institution}
                        onChange={(value) => handleOnChangeFilter("institution", value)}
                      />
                    </FieldBlock>
                    <FieldBlock label="Ano">
                      <FilterDropdown
                        placeholder="Todos"
                        options={fieldOptions.year}
                        loading={optionsLoading}
                        value={filter.year}
                        onChange={(value) => handleOnChangeFilter("year", value)}
                      />
                    </FieldBlock>
                    <FieldBlock label="Dificuldade">
                      <FilterDropdown
                        placeholder="Todas"
                        options={difficulties}
                        loading={optionsLoading}
                        value={filter.difficulty}
                        onChange={(value) => handleOnChangeFilter("difficulty", value)}
                      />
                    </FieldBlock>
                    <FieldBlock label="Origem">
                      <div className="flex flex-wrap gap-2" role="group" aria-label="Origem">
                        {origins.map((origin) => {
                          const active = filter.origin?.some((item) => item.value === origin.value) ?? false;
                          return (
                            <ToggleChip
                              key={origin.value}
                              active={active}
                              onClick={() => {
                                const next = active
                                  ? (filter.origin?.filter((item) => item.value !== origin.value) ?? [])
                                  : [...(filter.origin ?? []), origin];
                                handleOnChangeFilter("origin", next.length ? next : null);
                              }}
                            >
                              {origin.label}
                            </ToggleChip>
                          );
                        })}
                      </div>
                    </FieldBlock>
                  </div>
                </Section>

                <Section icon={Briefcase} title="Concursos">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {QUESTION_FIELD_FILTERS.map(({ key, label }) => (
                      <FieldBlock key={key} label={label}>
                        <FilterDropdown
                          placeholder="Todos"
                          options={fieldOptions[key]}
                          loading={optionsLoading}
                          value={filter[key]}
                          onChange={(value) => handleOnChangeFilter(key, value)}
                        />
                      </FieldBlock>
                    ))}
                  </div>
                </Section>

                <Section icon={SlidersHorizontal} title="Tipo e status">
                  <div className="space-y-4">
                    <FieldBlock label="Tipo de questão">
                      <div className="flex flex-wrap gap-2">
                        <ToggleChip
                          active={filter.isObjective}
                          onClick={() => handleOnChangeFilter("isObjective", !filter.isObjective)}
                        >
                          Objetivas
                        </ToggleChip>
                        <ToggleChip
                          active={filter.isDissertative}
                          onClick={() => handleOnChangeFilter("isDissertative", !filter.isDissertative)}
                        >
                          Dissertativas
                        </ToggleChip>
                      </div>
                    </FieldBlock>
                    <FieldBlock label="Minhas questões">
                      <div className="flex flex-wrap gap-2">
                        {QUESTION_STATUS.map(({ value, label }) => {
                          const active = filter.userQuestionStatus.includes(value);
                          return (
                            <ToggleChip
                              key={value}
                              active={active}
                              onClick={() =>
                                handleOnChangeFilter(
                                  "userQuestionStatus",
                                  active
                                    ? filter.userQuestionStatus.filter((status) => status !== value)
                                    : [...filter.userQuestionStatus, value],
                                )
                              }
                            >
                              {label}
                            </ToggleChip>
                          );
                        })}
                      </div>
                    </FieldBlock>
                  </div>
                </Section>

                <Section icon={Ban} title="Excluir questões">
                  <div className="flex flex-wrap gap-2">
                    <ToggleChip
                      active={filter.isFromUserLists}
                      onClick={() => handleOnChangeFilter("isFromUserLists", !filter.isFromUserLists)}
                    >
                      Das minhas listas
                    </ToggleChip>
                    <ToggleChip
                      active={filter.isInvalid}
                      onClick={() => handleOnChangeFilter("isInvalid", !filter.isInvalid)}
                    >
                      Anuladas
                    </ToggleChip>
                    <ToggleChip
                      active={filter.excludeFromExam}
                      onClick={() => handleOnChangeFilter("excludeFromExam", !filter.excludeFromExam)}
                    >
                      De simulados
                    </ToggleChip>
                  </div>
                </Section>

                {activeFilters > 0 && (
                  <div className="rounded-xl border border-border bg-muted/40 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground/80">
                        {activeFilters} filtro{activeFilters === 1 ? "" : "s"} selecionado
                        {activeFilters === 1 ? "" : "s"}
                      </p>
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="text-xs font-medium text-primary-soft-foreground hover:underline"
                      >
                        Limpar tudo
                      </button>
                    </div>
                    <QuestionsFiltersBadge onChangeFilter={setFilter} filter={filter} />
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="mx-auto max-w-2xl space-y-4 p-5 sm:p-6">
                {/* Available */}
                <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
                    {countQuery.isFetching ? (
                      <Loader2 className="size-5 animate-spin" />
                    ) : (
                      <Search className="size-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-muted-foreground">Questões disponíveis com seus filtros</p>
                    <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                      {countQuery.isFetching && countQuery.data === undefined ? "…" : available.toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => countQuery.refetch()}
                    disabled={countQuery.isFetching}
                    className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                    aria-label="Atualizar contagem"
                  >
                    <RefreshCw className={cn("size-4", countQuery.isFetching && "animate-spin")} />
                  </button>
                </div>

                {countQuery.isError && (
                  <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    Não foi possível contar as questões. Tente atualizar.
                  </p>
                )}

                {!countQuery.isFetching && countQuery.isSuccess && available === 0 ? (
                  <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
                    <p className="text-sm font-semibold text-foreground">Nenhuma questão encontrada</p>
                    <p className="mt-1 text-sm text-muted-foreground">Volte e afrouxe alguns filtros.</p>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="mt-4 text-sm font-medium text-primary-soft-foreground hover:underline"
                    >
                      Ajustar filtros
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <Label htmlFor="quantity" className="text-sm font-semibold text-foreground">
                          Questões na lista
                        </Label>
                        <p className="text-xs text-muted-foreground">Até {maxQuantity || MAX_QUESTIONS} por lista.</p>
                      </div>
                      <Input
                        id="quantity"
                        inputMode="numeric"
                        value={quantity || ""}
                        onChange={(event) => {
                          const value = Number(event.target.value.replace(/\D/g, ""));
                          setQuantity(Math.min(value, maxQuantity));
                        }}
                        disabled={!maxQuantity}
                        className="h-12 w-24 rounded-xl text-center text-xl font-semibold tabular-nums"
                      />
                    </div>

                    <Slider
                      value={[quantity]}
                      onValueChange={(value) => setQuantity(Array.isArray(value) ? value[0] : value)}
                      min={1}
                      max={Math.max(maxQuantity, 1)}
                      step={1}
                      disabled={maxQuantity <= 1}
                      aria-label="Quantidade de questões"
                    />

                    <div className="flex flex-wrap gap-2">
                      {QUANTITY_PRESETS.filter((preset) => preset <= maxQuantity).map((preset) => (
                        <ToggleChip key={preset} active={quantity === preset} onClick={() => setQuantity(preset)}>
                          {preset}
                        </ToggleChip>
                      ))}
                      {maxQuantity > 0 && !QUANTITY_PRESETS.includes(maxQuantity) && (
                        <ToggleChip active={quantity === maxQuantity} onClick={() => setQuantity(maxQuantity)}>
                          Todas ({maxQuantity})
                        </ToggleChip>
                      )}
                    </div>

                    {available > MAX_QUESTIONS && (
                      <p className="flex items-start gap-2 rounded-xl bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                        <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        As {quantity} questões serão sorteadas entre as {available.toLocaleString("pt-BR")} disponíveis.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="mx-auto max-w-2xl space-y-4 p-5 sm:p-6">
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Destino">
                  <DestinationCard
                    icon={FolderPlus}
                    title="Nova lista"
                    description="Cria uma lista com as questões."
                    selected={destination === "new-list"}
                    onSelect={() => setDestination("new-list")}
                  />
                  <DestinationCard
                    icon={ClipboardList}
                    title="Listas existentes"
                    description={`Adiciona a até ${MAX_LISTS} listas suas.`}
                    selected={destination === "existing-list"}
                    onSelect={() => setDestination("existing-list")}
                  />
                </div>

                {destination === "new-list" ? (
                  <div className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
                    <FieldBlock label="Nome da lista" htmlFor="list-name">
                      <Input
                        id="list-name"
                        autoFocus
                        value={listName}
                        onChange={(event) => setListName(event.target.value)}
                        disabled={isGenerating}
                        placeholder="Ex.: Revisão de Biologia"
                        className="h-11 rounded-xl"
                      />
                    </FieldBlock>
                    <FieldBlock label="Tag (opcional)">
                      <TagSelector value={listTag} onChange={setListTag} />
                    </FieldBlock>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex items-center gap-3 border-b border-border p-3">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          value={listSearch}
                          onChange={(event) => setListSearch(event.target.value)}
                          placeholder="Buscar lista…"
                          className="h-9 rounded-lg pl-9"
                        />
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {selectedLists.length}/{MAX_LISTS}
                      </span>
                    </div>

                    <ul className="max-h-72 divide-y divide-border/60 overflow-y-auto">
                      {listsQuery.isLoading && (
                        <li className="flex justify-center py-10">
                          <Loader2 className="size-5 animate-spin text-muted-foreground" />
                        </li>
                      )}
                      {!listsQuery.isLoading && filteredLists.length === 0 && (
                        <li className="px-4 py-10 text-center text-sm text-muted-foreground">
                          {listsQuery.data?.length ? "Nenhuma lista com esse nome." : "Você ainda não tem listas."}
                        </li>
                      )}
                      {filteredLists.map((list) => {
                        const selected = selectedLists.includes(list.id);
                        return (
                          <li key={list.id}>
                            <label
                              className={cn(
                                "flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors",
                                selected ? "bg-primary-soft" : "hover:bg-muted/50",
                              )}
                            >
                              <Checkbox
                                checked={selected}
                                onCheckedChange={() => toggleList(list.id)}
                                className="data-checked:border-primary data-checked:bg-primary"
                              />
                              <span className="min-w-0 flex-1">
                                <span
                                  className={cn(
                                    "block truncate text-sm font-medium",
                                    selected ? "text-primary-soft-foreground" : "text-foreground",
                                  )}
                                >
                                  {list.name}
                                </span>
                                {list.tag && <span className="block text-xs text-muted-foreground">{list.tag}</span>}
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>

                    <p className="border-t border-border bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
                      Questões que já estão na lista são ignoradas.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-card px-5 py-3.5 sm:px-6">
            <Button
              variant="ghost"
              onClick={() => setStep((current) => (current > 1 ? ((current - 1) as Step) : current))}
              disabled={step === 1 || isGenerating}
              className="text-muted-foreground disabled:opacity-0"
            >
              <ArrowLeft />
              Voltar
            </Button>

            {step < 3 ? (
              <Button
                onClick={() => goTo((step + 1) as Step)}
                disabled={step === 2 && (countQuery.isFetching || available === 0)}
              >
                {step === 1 ? "Ver questões" : `Continuar com ${quantity || 0}`}
                <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button onClick={handleGenerateList} disabled={!destinationReady || isGenerating}>
                {isGenerating ? <Loader2 className="size-4 animate-spin" /> : <ListPlus className="size-4" />}
                {isGenerating ? "Gerando…" : destination === "new-list" ? "Criar lista" : "Adicionar questões"}
              </Button>
            )}
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */

function StepItem({
  number,
  title,
  description,
  state,
  onClick,
}: {
  number: number;
  title: string;
  description: string;
  state: "active" | "done" | "todo";
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={state === "active" ? "step" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
          state === "active" ? "bg-primary-soft" : "hover:bg-muted/70",
        )}
      >
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
            state === "todo"
              ? "border border-border bg-muted text-muted-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {state === "done" ? <Check className="size-4" /> : number}
        </span>
        <span className="min-w-0">
          <span
            className={cn(
              "block text-sm font-semibold",
              state === "active"
                ? "text-primary-soft-foreground"
                : state === "done"
                  ? "text-foreground"
                  : "text-muted-foreground",
            )}
          >
            {title}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{description}</span>
        </span>
      </button>
    </li>
  );
}

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card">
      <header className="flex items-center gap-2.5 border-b border-border/60 px-5 py-3.5">
        <Icon className="size-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description && <span className="hidden text-xs text-muted-foreground sm:inline">· {description}</span>}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function FieldBlock({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} className="mb-2 block text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function ToggleChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        active
          ? "border-primary/30 bg-primary-soft text-primary-soft-foreground"
          : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground",
      )}
    >
      {active && <Check className="size-3.5" />}
      {children}
    </button>
  );
}

function DestinationCard({
  icon: Icon,
  title,
  description,
  selected,
  onSelect,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        selected
          ? "border-primary bg-primary-soft ring-1 ring-primary"
          : "border-border bg-card hover:border-primary/50",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

export default GenerateListDialog;
