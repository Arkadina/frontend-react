import { usePlansDialog } from "@/stores/plansDialog";
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, ListPlus, Loader2, Minus, Plus, Search, X } from "lucide-react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { TagSelector } from "@/components/shared/TagSelector";
import { disciplineConfig, tags } from "@/constants/disciplines";
import { useQuestionFilterOptions } from "@/hooks/useQuestionFilterOptions";
import { cn } from "@/lib/utils";
import { useUserStore } from "@/providers/UserStoreProvider";
import { fetchQuestions, type Filter as FilterType } from "@/utils/fetchQuestions";
import { QUESTION_FIELD_FILTERS } from "@/utils/questionFilterFields";
import { createClient } from "@/utils/supabase/client";

import QuestionCheckbox from "@/pages/questoes/components/filters/QuestionCheckbox";
import DialogUserFilters from "@/pages/questoes/components/filters/DialogUserFilters";
import FilterDropdown, { DROPDOWN_TRIGGER_CLASS } from "@/pages/questoes/components/filters/FilterDropdown";
import {
  defaultFilter,
  difficulties,
  origins,
  QUESTION_STATUS,
  setFilterField,
} from "@/pages/questoes/components/filters/filterOptions";
import { getFilterBadges } from "@/pages/questoes/components/filters/QuestionsFiltersBadge";
import QuestionSubjectCategoryFilter from "@/pages/questoes/components/filters/QuestionSubjectCategoryFilter";

const MAX_QUESTIONS = 100;
const MAX_LISTS = 5;
const DEFAULT_QUANTITY = 20;
const QUANTITY_PRESETS = [10, 20, 50, 100];

const ACTION_CLASS =
  "flex h-8 items-center gap-1.5 text-xs font-medium text-foreground/75 transition-colors hover:text-primary-soft-foreground";

type Destination = "new-list" | "existing-list";
type Tag = { value: string; label: string };
type UserList = { id: string; name: string; tag: string | null };

/** O que está marcado num select ("2023, 2024"), para mostrar no botão no lugar de "Todos". */
function selectedLabels(...groups: (Tag[] | null | undefined)[]) {
  return groups.flatMap((group) => group?.map((item) => item.label) ?? []).join(", ");
}

/** Quantos filtros de "Mais filtros" estão marcados. */
function countAdvancedFilters(filter: FilterType) {
  return (
    QUESTION_FIELD_FILTERS.reduce((total, { key }) => total + (filter[key]?.length ?? 0), 0) +
    filter.userQuestionStatus.length +
    Number(filter.isInvalid) +
    Number(filter.excludeFromExam) +
    Number(filter.isFromUserLists)
  );
}

/** Nome sugerido a partir da disciplina e do ano: "Português 2024". */
function suggestListName(filter: FilterType) {
  const subjects = filter.subject?.map((item) => item.label) ?? [];
  const years = filter.year?.map((item) => item.label) ?? [];
  const parts = [subjects.length <= 2 ? subjects.join(" e ") : "", years.length === 1 ? years[0] : ""];
  return parts.filter(Boolean).join(" ");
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
  const [filter, setFilter] = useState<FilterType>(defaultFilter);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [chosenQuantity, setQuantity] = useState(DEFAULT_QUANTITY);
  const [destination, setDestination] = useState<Destination>("new-list");
  /** null = a pessoa ainda não mexeu no nome, então vale o sugerido. */
  const [typedName, setTypedName] = useState<string | null>(null);
  const [listTag, setListTag] = useState<Tag | null>(null);
  const [selectedLists, setSelectedLists] = useState<string[]>([]);
  const [listSearch, setListSearch] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  /* ---------- data ---------- */

  // A contagem acompanha os filtros, mas espera uma pausa para não consultar o banco a cada clique.
  const [countedFilter, setCountedFilter] = useState(filter);
  useEffect(() => {
    const timer = setTimeout(() => setCountedFilter(filter), 300);
    return () => clearTimeout(timer);
  }, [filter]);

  const countQuery = useQuery({
    queryKey: ["generate-list-count", countedFilter],
    queryFn: async () => {
      const { count } = await fetchQuestions({ supabase, page: 1, ...countedFilter, onlyCount: true });
      return count ?? 0;
    },
    enabled: open && countedFilter === filter,
    placeholderData: keepPreviousData,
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
    enabled: open && destination === "existing-list" && Boolean(user),
  });

  useEffect(() => {
    if (listsQuery.error) toast.error("Erro ao buscar as suas listas.");
  }, [listsQuery.error]);

  const isCounting = countedFilter !== filter || countQuery.isFetching;
  const countFailed = !isCounting && countQuery.isError;
  const available = countFailed ? undefined : countQuery.data;
  const maxQuantity = Math.min(available ?? MAX_QUESTIONS, MAX_QUESTIONS);
  // A quantidade escolhida nunca passa do que os filtros têm a oferecer.
  const quantity = Math.min(chosenQuantity, maxQuantity);
  const listName = typedName ?? suggestListName(filter);

  const badges = getFilterBadges(filter, setFilter);
  if (filter.search?.trim()) {
    badges.unshift({
      id: "search",
      label: `"${filter.search.trim()}"`,
      onRemove: () => setFilter({ ...filter, search: "" }),
    });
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
  }

  function handleOpenChange(next: boolean) {
    if (isGenerating) return;
    setOpen(next);
    if (!next) return;
    const startFilter = { ...initialFilter, onlyCount: undefined };
    setFilter(startFilter);
    setCountedFilter(startFilter);
    // Se a página já veio com um filtro avançado, começa aberto.
    setShowAdvanced(countAdvancedFilters(startFilter) > 0);
    setQuantity(DEFAULT_QUANTITY);
    setDestination("new-list");
    setTypedName(null);
    setListTag(null);
    setSelectedLists([]);
    setListSearch("");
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

  const destinationReady = destination === "new-list" ? listName.trim().length > 0 : selectedLists.length > 0;
  const canGenerate = destinationReady && !isCounting && Boolean(available) && quantity > 0 && !isGenerating;

  async function handleGenerateList() {
    if (!canGenerate) return;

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
    }
  }

  /* ---------- render ---------- */

  const advancedCount = countAdvancedFilters(filter);
  const questionsLabel = `${quantity} ${quantity === 1 ? "questão" : "questões"}`;

  const generateButton = (
    <Button onClick={handleGenerateList} disabled={!canGenerate} className="h-11 w-full">
      {isGenerating && <Loader2 className="size-4 animate-spin" />}
      {isGenerating
        ? "Gerando…"
        : destination === "new-list"
          ? `Gerar lista com ${questionsLabel}`
          : `Adicionar ${questionsLabel}`}
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={children} />

      <DialogContent
        showCloseButton={false}
        className="flex h-[min(94dvh,740px)] w-[calc(100%-1rem)] max-w-none flex-col gap-0 overflow-hidden bg-background text-foreground [--dialog-p:0px] sm:max-w-5xl"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-border px-5 py-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ListPlus className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-base font-semibold">Gerar lista</DialogTitle>
            <DialogDescription className="text-xs">Filtre as questões e escolha onde salvar</DialogDescription>
          </div>
          <DialogClose className="shrink-0 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="sr-only">Fechar</span>
            <X className="size-4" />
          </DialogClose>
        </header>

        {/* No celular as duas colunas viram uma só e rolam juntas. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {/* ============ FILTROS ============ */}
          <div className="flex min-w-0 shrink-0 flex-col md:min-h-0 md:flex-1 md:shrink">
            <div className="space-y-4 p-5 md:min-h-0 md:flex-1 md:overflow-y-auto">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  aria-label="Palavra-chave"
                  placeholder="Buscar por palavra-chave"
                  value={filter.search ?? ""}
                  onChange={(event) => handleOnChangeFilter("search", event.target.value)}
                  className="h-10 bg-card pl-9"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <FieldBlock label="Origem">
                  <div role="group" aria-label="Origem" className="grid grid-cols-2 gap-2">
                    {origins.map((origin) => {
                      const active = filter.origin?.some((item) => item.value === origin.value) ?? false;
                      return (
                        <ToggleChip
                          key={origin.value}
                          active={active}
                          className="h-10"
                          onClick={() => {
                            const next = active
                              ? (filter.origin ?? []).filter((item) => item.value !== origin.value)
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

                <FieldBlock label="Tipo de questão">
                  <div role="group" aria-label="Tipo de questão" className="grid grid-cols-2 gap-2">
                    <ToggleChip
                      active={filter.isObjective}
                      className="h-10"
                      onClick={() => handleOnChangeFilter("isObjective", !filter.isObjective)}
                    >
                      Objetivas
                    </ToggleChip>
                    <ToggleChip
                      active={filter.isDissertative}
                      className="h-10"
                      onClick={() => handleOnChangeFilter("isDissertative", !filter.isDissertative)}
                    >
                      Dissertativas
                    </ToggleChip>
                  </div>
                </FieldBlock>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FieldBlock label="Disciplina e assunto" className="col-span-2">
                  <QuestionSubjectCategoryFilter
                    subjects={fieldOptions.subjects}
                    loading={optionsLoading}
                    filter={filter}
                    onChangeFilter={setFilter}
                    placeholder={selectedLabels(filter.subject, filter.category, filter.subcategory) || "Todas"}
                    triggerClassName={DROPDOWN_TRIGGER_CLASS}
                  />
                </FieldBlock>
                <FieldBlock label="Instituição">
                  <FilterDropdown
                    placeholder={selectedLabels(filter.institution) || "Todas"}
                    options={fieldOptions.institution}
                    loading={optionsLoading}
                    value={filter.institution}
                    onChange={(value) => handleOnChangeFilter("institution", value)}
                  />
                </FieldBlock>
                <FieldBlock label="Ano">
                  <FilterDropdown
                    placeholder={selectedLabels(filter.year) || "Todos"}
                    options={fieldOptions.year}
                    loading={optionsLoading}
                    value={filter.year}
                    onChange={(value) => handleOnChangeFilter("year", value)}
                  />
                </FieldBlock>
              </div>

              <FieldBlock label="Dificuldade">
                <div role="group" aria-label="Dificuldade" className="grid grid-cols-3 gap-2">
                  {difficulties.map((difficulty) => {
                    const active = filter.difficulty?.some((item) => item.value === difficulty.value) ?? false;
                    return (
                      <ToggleChip
                        key={difficulty.value}
                        active={active}
                        className="h-10"
                        onClick={() => {
                          const next = active
                            ? (filter.difficulty ?? []).filter((item) => item.value !== difficulty.value)
                            : [...(filter.difficulty ?? []), difficulty];
                          handleOnChangeFilter("difficulty", next.length ? next : null);
                        }}
                      >
                        {difficulty.label}
                      </ToggleChip>
                    );
                  })}
                </div>
              </FieldBlock>

              <button
                type="button"
                aria-expanded={showAdvanced}
                onClick={() => setShowAdvanced((value) => !value)}
                className="flex flex-wrap items-center gap-x-2 text-left text-sm"
              >
                <span className="flex items-center gap-1.5 font-semibold text-primary">
                  {showAdvanced ? <Minus className="size-4" /> : <Plus className="size-4" />}
                  {showAdvanced ? "Menos filtros" : "Mais filtros"}
                </span>
                {!showAdvanced && (
                  <span className="text-xs text-muted-foreground">
                    {advancedCount > 0
                      ? `${advancedCount} ${advancedCount === 1 ? "ativo" : "ativos"}`
                      : "Banca, cargo, nível, área de formação e outros"}
                  </span>
                )}
              </button>

              {showAdvanced && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <FieldBlock label="Banca">
                      <FilterDropdown
                        placeholder={selectedLabels(filter.examBoard) || "Todas"}
                        options={fieldOptions.examBoard}
                        loading={optionsLoading}
                        value={filter.examBoard}
                        onChange={(value) => handleOnChangeFilter("examBoard", value)}
                      />
                    </FieldBlock>
                    <FieldBlock label="Cargo">
                      <FilterDropdown
                        placeholder={selectedLabels(filter.position) || "Todos"}
                        options={fieldOptions.position}
                        loading={optionsLoading}
                        value={filter.position}
                        onChange={(value) => handleOnChangeFilter("position", value)}
                      />
                    </FieldBlock>
                    <FieldBlock label="Nível">
                      <FilterDropdown
                        placeholder={selectedLabels(filter.level) || "Todos"}
                        options={fieldOptions.level}
                        loading={optionsLoading}
                        value={filter.level}
                        onChange={(value) => handleOnChangeFilter("level", value)}
                      />
                    </FieldBlock>
                    <FieldBlock label="Área de formação">
                      <FilterDropdown
                        placeholder={selectedLabels(filter.educationField) || "Todas"}
                        options={fieldOptions.educationField}
                        loading={optionsLoading}
                        value={filter.educationField}
                        onChange={(value) => handleOnChangeFilter("educationField", value)}
                      />
                    </FieldBlock>
                  </div>

                  <FieldBlock label="Minhas questões">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
                      {QUESTION_STATUS.map(({ value, label }) => (
                        <QuestionCheckbox
                          key={value}
                          label={label}
                          checked={filter.userQuestionStatus.includes(value)}
                          onCheckedChange={(checked) =>
                            handleOnChangeFilter(
                              "userQuestionStatus",
                              checked
                                ? [...filter.userQuestionStatus, value]
                                : filter.userQuestionStatus.filter((status) => status !== value),
                            )
                          }
                        />
                      ))}
                    </div>
                  </FieldBlock>

                  <FieldBlock label="Excluir questões">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
                      <QuestionCheckbox
                        label="Anuladas"
                        checked={filter.isInvalid}
                        onCheckedChange={(checked) => handleOnChangeFilter("isInvalid", checked)}
                      />
                      <QuestionCheckbox
                        label="De simulados"
                        checked={filter.excludeFromExam}
                        onCheckedChange={(checked) => handleOnChangeFilter("excludeFromExam", checked)}
                      />
                      <QuestionCheckbox
                        label="Das minhas listas"
                        checked={filter.isFromUserLists}
                        onCheckedChange={(checked) => handleOnChangeFilter("isFromUserLists", checked)}
                      />
                    </div>
                  </FieldBlock>
                </>
              )}
            </div>

            <div className="mx-5 shrink-0 border-t border-border py-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <p className="mr-auto text-xs font-medium text-muted-foreground">
                  {badges.length === 0
                    ? "Nenhum filtro ativo"
                    : `${badges.length} ${badges.length === 1 ? "filtro ativo" : "filtros ativos"}`}
                </p>
                <DialogUserFilters filter={filter} onChangeFilter={setFilter} actionClassName={ACTION_CLASS} />
                {badges.length > 0 && (
                  <button type="button" onClick={handleClearFilters} className={ACTION_CLASS}>
                    Limpar tudo
                  </button>
                )}
              </div>
              {badges.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5 md:max-h-16 md:overflow-y-auto">
                  {badges.map((badge) => (
                    <li
                      key={badge.id}
                      className="flex items-center gap-1 rounded-full bg-primary-soft py-1 pl-3 pr-1.5 text-xs font-medium text-primary-soft-foreground"
                    >
                      {badge.label}
                      <button
                        type="button"
                        aria-label={`Remover filtro ${badge.label}`}
                        onClick={badge.onRemove}
                        className="rounded-full p-0.5 transition-colors hover:bg-primary/10"
                      >
                        <X className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* ============ LISTA ============ */}
          <aside className="flex shrink-0 flex-col border-t border-border bg-muted/40 md:min-h-0 md:w-[340px] md:border-l md:border-t-0">
            <div className="space-y-5 p-5 md:min-h-0 md:flex-1 md:overflow-y-auto">
              <div className="border-b border-border pb-5" aria-live="polite">
                <p className="text-xs font-medium text-muted-foreground">Questões disponíveis</p>
                <p className="mt-1 flex items-center gap-2 text-4xl font-bold tabular-nums tracking-tight">
                  <span className={cn(isCounting && "opacity-50")}>{available?.toLocaleString("pt-BR") ?? "—"}</span>
                  {isCounting && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
                </p>
                {countFailed ? (
                  <p className="mt-1 text-xs text-destructive">
                    Não foi possível contar.{" "}
                    <button type="button" onClick={() => countQuery.refetch()} className="font-medium underline">
                      Tentar de novo
                    </button>
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {!isCounting && available === 0
                      ? "Remova algum filtro para encontrar questões."
                      : "com os filtros atuais"}
                  </p>
                )}
              </div>

              <FieldBlock label="Quantas questões" htmlFor="quantity">
                <div className="flex h-10 items-center rounded-md border border-border bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
                  <button
                    type="button"
                    aria-label="Diminuir"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(quantity - 1)}
                    className="grid h-full w-10 place-items-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  >
                    <Minus className="size-4" />
                  </button>
                  <input
                    id="quantity"
                    inputMode="numeric"
                    value={quantity || ""}
                    onChange={(event) => setQuantity(Number(event.target.value.replace(/\D/g, "")))}
                    disabled={!maxQuantity}
                    className="min-w-0 flex-1 bg-transparent text-center text-base font-semibold tabular-nums outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Aumentar"
                    disabled={quantity >= maxQuantity}
                    onClick={() => setQuantity(quantity + 1)}
                    className="grid h-full w-10 place-items-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {QUANTITY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={quantity === preset}
                      disabled={preset > maxQuantity}
                      onClick={() => setQuantity(preset)}
                      className={cn(
                        "h-8 rounded-md border text-xs font-medium tabular-nums transition-colors disabled:opacity-40",
                        quantity === preset
                          ? "border-primary bg-primary-soft text-primary-soft-foreground"
                          : "border-border bg-card text-muted-foreground enabled:hover:border-primary/50 enabled:hover:text-foreground",
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                {(available ?? 0) > MAX_QUESTIONS && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Até {MAX_QUESTIONS} por lista, sorteadas entre as disponíveis.
                  </p>
                )}
              </FieldBlock>

              <FieldBlock label="Salvar em">
                <Select value={destination} onValueChange={(value) => setDestination(value as Destination)}>
                  <SelectTrigger aria-label="Salvar em" className="w-full bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new-list">Nova lista</SelectItem>
                    <SelectItem value="existing-list">Listas existentes</SelectItem>
                  </SelectContent>
                </Select>
              </FieldBlock>

              {destination === "new-list" ? (
                <>
                  <FieldBlock label="Nome da lista" htmlFor="list-name">
                    <Input
                      id="list-name"
                      value={listName}
                      onChange={(event) => setTypedName(event.target.value)}
                      disabled={isGenerating}
                      placeholder="Ex.: Revisão de Biologia"
                      className="h-10 bg-card"
                    />
                  </FieldBlock>
                  <FieldBlock label="Tag (opcional)">
                    <TagSelector value={listTag} onChange={setListTag} className="gap-1.5" />
                  </FieldBlock>
                </>
              ) : (
                <div role="group" aria-label="Listas">
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-muted-foreground">
                      {selectedLists.length === 0
                        ? `Escolha até ${MAX_LISTS} listas`
                        : `${selectedLists.length} de ${MAX_LISTS} ${selectedLists.length === 1 ? "selecionada" : "selecionadas"}`}
                    </span>
                    {selectedLists.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedLists([])}
                        className="font-medium text-primary-soft-foreground hover:underline"
                      >
                        Limpar
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="search"
                      aria-label="Buscar lista"
                      value={listSearch}
                      onChange={(event) => setListSearch(event.target.value)}
                      placeholder="Buscar lista…"
                      className="h-10 bg-card pl-9"
                    />
                  </div>

                  <ul className="-mr-2 mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-2 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]">
                    {listsQuery.isLoading && (
                      <li className="flex justify-center py-10">
                        <Loader2 className="size-5 animate-spin text-muted-foreground" />
                      </li>
                    )}
                    {!listsQuery.isLoading && filteredLists.length === 0 && (
                      <li className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                        {listsQuery.data?.length ? "Nenhuma lista com esse nome." : "Você ainda não tem listas."}
                      </li>
                    )}
                    {filteredLists.map((list) => {
                      const selected = selectedLists.includes(list.id);
                      const blocked = !selected && selectedLists.length >= MAX_LISTS;
                      const discipline = disciplineConfig[list.tag ?? ""] ?? disciplineConfig.Outros;
                      const Icon = discipline.icon;
                      return (
                        <li key={list.id}>
                          <label
                            title={list.name}
                            className={cn(
                              "flex items-center gap-3 rounded-lg border p-2.5 transition-colors",
                              selected ? "border-primary bg-primary-soft" : "border-border bg-card",
                              blocked ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                              !selected && !blocked && "hover:border-primary/50",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-9 shrink-0 place-items-center rounded-lg",
                                selected ? "bg-primary text-primary-foreground" : discipline.color,
                              )}
                            >
                              <Icon className="size-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-foreground">{list.name}</span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {tags.find((tag) => tag.value === list.tag)?.label ?? list.tag ?? "Sem tag"}
                              </span>
                            </span>
                            <Checkbox
                              checked={selected}
                              disabled={blocked || isGenerating}
                              onCheckedChange={() => toggleList(list.id)}
                            />
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <p className="mt-2 text-xs text-muted-foreground">Questões que já estão na lista são ignoradas.</p>
                </div>
              )}
            </div>

            <div className="hidden shrink-0 p-5 pt-3 md:block">{generateButton}</div>
          </aside>
        </div>

        {/* No celular o botão fica sempre à vista. */}
        <div className="shrink-0 border-t border-border p-4 md:hidden">{generateButton}</div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */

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

function ToggleChip({
  active,
  onClick,
  className,
  children,
}: {
  active: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        active
          ? "border-primary bg-primary-soft text-primary-soft-foreground"
          : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
        className,
      )}
    >
      {active && <Check className="size-3.5" />}
      {children}
    </button>
  );
}

export default GenerateListDialog;
