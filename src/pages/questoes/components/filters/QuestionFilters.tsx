import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Check,
  CircleMinus,
  CirclePlus,
  GraduationCap,
  Landmark,
  ListChecks,
  PenLine,
  RotateCcw,
  Search,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useQuestionFilterOptions } from "@/hooks/useQuestionFilterOptions";
import { cn } from "@/lib/utils";
import type { Filter as FilterType } from "@/utils/fetchQuestions";
import { QUESTION_FIELD_FILTERS } from "@/utils/questionFilterFields";

import DialogUserFilters from "@/pages/questoes/components/filters/DialogUserFilters";
import FilterDropdown, { DROPDOWN_TRIGGER_CLASS } from "@/pages/questoes/components/filters/FilterDropdown";
import QuestionCheckbox from "@/pages/questoes/components/filters/QuestionCheckbox";
import QuestionSubjectCategoryFilter from "@/pages/questoes/components/filters/QuestionSubjectCategoryFilter";
import QuestionsFiltersBadge, { getFilterBadges } from "@/pages/questoes/components/filters/QuestionsFiltersBadge";
import {
  defaultFilter,
  difficulties,
  origins,
  QUESTION_STATUS,
  setFilterField,
} from "@/pages/questoes/components/filters/filterOptions";

type QuestionFiltersProps = {
  /** Filtro em uso na lista. */
  filter: FilterType;
  /** Aplica um novo filtro à lista (aceita uma função, como o setState). */
  onApply: (next: FilterType | ((current: FilterType) => FilterType)) => void;
};

/** Origem da questão: também dá para marcar as duas (nenhuma marcada = todas). */
const ORIGIN_ICONS: Record<string, LucideIcon> = { vestibular: GraduationCap, concurso: Landmark };

const TAB_GROUP_CLASS = "inline-flex max-w-full h-10 gap-1 overflow-x-auto rounded-lg bg-card p-1";

const ACTION_CLASS =
  "flex h-8 items-center gap-2 text-sm font-medium text-foreground/75 transition-colors hover:text-primary-soft-foreground";

/** Quantos filtros estão marcados (some quando não há nenhum). */
function CountPill({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-[18px] tabular-nums text-primary-foreground">
      {count}
    </span>
  );
}

/** Aba que liga/desliga um filtro. */
function ToggleTab({
  icon: Icon,
  label,
  selected,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-sm transition-colors",
        selected
          ? "bg-primary-soft font-medium text-primary-soft-foreground ring-1 ring-inset ring-primary/20"
          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} />
      {label}
      {selected && <Check className="size-3.5" strokeWidth={2.5} />}
    </button>
  );
}

/** Tipos de questão: dá para marcar os dois (nenhum marcado = todos). */
const TYPE_TABS = [
  { key: "isObjective", label: "Objetivas", icon: ListChecks },
  { key: "isDissertative", label: "Dissertativas", icon: PenLine },
] as const;

/** Linha de caixas de seleção: rótulo à esquerda (em cima no celular). */
function CheckboxRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 md:grid-cols-[160px_minmax(0,1fr)] md:items-center md:gap-6">
      <p className="text-sm font-semibold text-foreground">{label}</p>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">{children}</div>
    </div>
  );
}

export default function QuestionFilters({ filter, onApply }: QuestionFiltersProps) {
  // Banca, cargo, instituição, ano etc. vêm das questões cadastradas.
  const { options: fieldOptions, isLoading: optionsLoading } = useQuestionFilterOptions();

  const advancedCount =
    QUESTION_FIELD_FILTERS.reduce((total, { key }) => total + (filter[key]?.length ?? 0), 0) +
    Number(filter.isInvalid) +
    Number(filter.excludeFromExam) +
    Number(filter.isFromUserLists) +
    filter.userQuestionStatus.length;

  const panelId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Se o link já veio com um filtro avançado, começa aberto.
  const [showAdvanced, setShowAdvanced] = useState(advancedCount > 0);

  // Os filtros valem na hora. Só a palavra-chave espera a pessoa parar de digitar.
  const search = filter.search ?? "";
  const [keyword, setKeyword] = useState(search);
  const [appliedKeyword, setAppliedKeyword] = useState(search);
  const [lastSearch, setLastSearch] = useState(search);
  if (lastSearch !== search) {
    setLastSearch(search);
    // Só acompanha mudanças vindas de fora (cabeçalho, voltar): as do próprio campo
    // não podem reescrever o que a pessoa ainda está digitando.
    if (search !== appliedKeyword) {
      setAppliedKeyword(search);
      setKeyword(search);
    }
  }
  const keywordTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Sair da página com uma busca pendente não pode mexer na URL da próxima.
  useEffect(() => () => clearTimeout(keywordTimer.current), []);

  function applyKeyword(value: string, delay = 0) {
    clearTimeout(keywordTimer.current);
    keywordTimer.current = setTimeout(() => {
      setAppliedKeyword(value.trim());
      onApply((current) => ({ ...current, search: value.trim() }));
    }, delay);
  }

  const setField = <Key extends keyof FilterType>(key: Key, value: FilterType[Key]) =>
    onApply((current) => setFilterField(current, key, value));

  const badges = getFilterBadges(filter, onApply);

  function clear() {
    clearTimeout(keywordTimer.current);
    setKeyword("");
    setAppliedKeyword("");
    onApply({ ...defaultFilter, search: "" });
  }

  return (
    <div>
      {/* Busca, origem e tipo. No celular, só a busca fica sempre visível: o resto abre em "Filtros". */}
      <div className="flex flex-wrap gap-3">
        <form
          role="search"
          className="flex h-10 min-w-0 flex-1 overflow-hidden rounded-md border border-border bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 md:min-w-full lg:min-w-0"
          onSubmit={(event) => {
            event.preventDefault();
            applyKeyword(keyword);
          }}
        >
          <input
            type="search"
            placeholder="Buscar questões"
            aria-label="Palavra-chave"
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              applyKeyword(event.target.value, 400);
            }}
            className="min-w-0 flex-1 bg-transparent px-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            aria-label="Buscar"
            title="Buscar"
            className="grid w-10 shrink-0 place-items-center bg-primary-soft text-primary transition-colors hover:bg-primary/10"
          >
            <Search className="size-4" />
          </button>
        </form>

        <Button
          variant="outline"
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          onClick={() => setMobileOpen((value) => !value)}
          className="md:hidden"
        >
          <SlidersHorizontal />
          Filtros
          <CountPill count={badges.length} />
        </Button>

        <div className={cn("w-full flex-wrap gap-3 md:flex lg:w-auto", mobileOpen ? "flex" : "hidden")}>
          <div role="group" aria-label="Origem da questão" className={TAB_GROUP_CLASS}>
            {origins.map((origin) => {
              const selected = filter.origin?.some((item) => item.value === origin.value) ?? false;
              return (
                <ToggleTab
                  key={origin.value}
                  icon={ORIGIN_ICONS[origin.value] ?? GraduationCap}
                  label={origin.label}
                  selected={selected}
                  onClick={() => {
                    const next = selected
                      ? (filter.origin ?? []).filter((item) => item.value !== origin.value)
                      : [...(filter.origin ?? []), origin];
                    setField("origin", next.length ? next : null);
                  }}
                />
              );
            })}
          </div>

          <div role="group" aria-label="Tipo de questão" className={TAB_GROUP_CLASS}>
            {TYPE_TABS.map(({ key, label, icon }) => (
              <ToggleTab
                key={key}
                icon={icon}
                label={label}
                selected={filter[key]}
                onClick={() => setField(key, !filter[key])}
              />
            ))}
          </div>
        </div>
      </div>

      <div id={panelId} className={cn("md:block", !mobileOpen && "hidden")}>
        {/* Grade de campos */}
        <div className="mt-3.5 grid grid-cols-2 gap-3.5 md:grid-cols-4">
          <QuestionSubjectCategoryFilter
            subjects={fieldOptions.subjects}
            loading={optionsLoading}
            filter={filter}
            onChangeFilter={onApply}
            placeholder="Disciplina"
            triggerClassName={DROPDOWN_TRIGGER_CLASS}
          />
          <FilterDropdown
            placeholder="Instituição"
            options={fieldOptions.institution}
            loading={optionsLoading}
            value={filter.institution}
            onChange={(value) => setField("institution", value)}
          />
          <FilterDropdown
            placeholder="Ano"
            options={fieldOptions.year}
            loading={optionsLoading}
            value={filter.year}
            onChange={(value) => setField("year", value)}
          />
          <FilterDropdown
            placeholder="Dificuldade"
            options={fieldOptions.difficulty.map(
              (option) => difficulties.find((item) => item.value === option.value) ?? option,
            )}
            loading={optionsLoading}
            value={filter.difficulty}
            onChange={(value) => setField("difficulty", value)}
          />

          {showAdvanced &&
            QUESTION_FIELD_FILTERS.map(({ key, placeholder }) => (
              <FilterDropdown
                key={key}
                placeholder={placeholder}
                options={fieldOptions[key]}
                loading={optionsLoading}
                value={filter[key]}
                onChange={(value) => setField(key, value)}
              />
            ))}
        </div>

        {showAdvanced && (
          <div className="mt-6 space-y-5">
            <CheckboxRow label="Excluir questões">
              <QuestionCheckbox
                label="Anuladas"
                checked={filter.isInvalid}
                onCheckedChange={(checked) => setField("isInvalid", checked)}
              />
              <QuestionCheckbox
                label="De simulados"
                checked={filter.excludeFromExam}
                onCheckedChange={(checked) => setField("excludeFromExam", checked)}
              />
              <QuestionCheckbox
                label="Das minhas listas"
                checked={filter.isFromUserLists}
                onCheckedChange={(checked) => setField("isFromUserLists", checked)}
              />
            </CheckboxRow>

            <CheckboxRow label="Minhas questões">
              {QUESTION_STATUS.map(({ value, label }) => (
                <QuestionCheckbox
                  key={value}
                  label={label}
                  checked={filter.userQuestionStatus.includes(value)}
                  onCheckedChange={(checked) =>
                    setField(
                      "userQuestionStatus",
                      checked
                        ? [...filter.userQuestionStatus, value]
                        : filter.userQuestionStatus.filter((status) => status !== value),
                    )
                  }
                />
              ))}
            </CheckboxRow>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((value) => !value)}
            className={cn(ACTION_CLASS, "mr-auto")}
          >
            {showAdvanced ? <CircleMinus className="size-4" /> : <CirclePlus className="size-4" />}
            {showAdvanced ? "Menos filtros" : "Mais filtros"}
            {!showAdvanced && <CountPill count={advancedCount} />}
          </button>

          <DialogUserFilters filter={filter} onChangeFilter={onApply} actionClassName={ACTION_CLASS} />
        </div>
      </div>

      {/* Filtros escolhidos */}
      {(badges.length > 0 || filter.search) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4">
          <QuestionsFiltersBadge filter={filter} onChangeFilter={onApply} />
          <button type="button" onClick={clear} className={ACTION_CLASS}>
            <RotateCcw className="size-4" />
            Limpar
          </button>
        </div>
      )}
    </div>
  );
}
