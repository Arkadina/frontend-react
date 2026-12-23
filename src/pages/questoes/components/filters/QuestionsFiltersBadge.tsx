import { X } from "lucide-react";

import type { Option } from "@/components/ui/multiselect";
import { QUESTION_STATUS } from "@/pages/questoes/components/filters/filterOptions";
import type { Filter } from "@/utils/fetchQuestions";
import { QUESTION_FIELD_FILTERS } from "@/utils/questionFilterFields";

type QuestionsFiltersBadgeProps = {
  filter: Filter;
  onChangeFilter: (filter: Filter) => void;
};

type OptionKey = {
  [K in keyof Filter]-?: NonNullable<Filter[K]> extends Option[] ? K : never;
}[keyof Filter];

type BooleanKey = {
  [K in keyof Filter]-?: Filter[K] extends boolean ? K : never;
}[keyof Filter];

const OPTION_KEYS: OptionKey[] = [
  "difficulty",
  "origin",
  "institution",
  "year",
  "subject",
  "category",
  "subcategory",
  ...QUESTION_FIELD_FILTERS.map(({ key }) => key),
];

const BOOLEAN_LABELS: [BooleanKey, string][] = [
  ["excludeFromExam", "Excluir de simulados"],
  ["isObjective", "Objetivas"],
  ["isDissertative", "Dissertativas"],
  ["isInvalid", "Excluir anuladas"],
  ["isFromUserLists", "Excluir das minhas listas"],
];

type FilterBadge = { id: string; label: string; onRemove: () => void };

/** Lista os filtros ativos, cada um com a ação que o remove. */
export function getFilterBadges(filter: Filter, onChangeFilter: (filter: Filter) => void): FilterBadge[] {
  const badges: FilterBadge[] = [];

  for (const key of OPTION_KEYS) {
    for (const option of filter[key] ?? []) {
      badges.push({
        id: `${key}-${option.value}`,
        label: option.label,
        onRemove: () => {
          const next = (filter[key] ?? []).filter((item) => item.value !== option.value);
          onChangeFilter({ ...filter, [key]: next.length ? next : null });
        },
      });
    }
  }

  for (const [key, label] of BOOLEAN_LABELS) {
    if (filter[key]) {
      badges.push({ id: key, label, onRemove: () => onChangeFilter({ ...filter, [key]: false }) });
    }
  }

  for (const { value, label } of QUESTION_STATUS) {
    if (filter.userQuestionStatus.includes(value)) {
      badges.push({
        id: `status-${value}`,
        label,
        onRemove: () =>
          onChangeFilter({
            ...filter,
            userQuestionStatus: filter.userQuestionStatus.filter((status) => status !== value),
          }),
      });
    }
  }

  return badges;
}

/** Filtros ativos; cada um pode ser removido individualmente. */
export default function QuestionsFiltersBadge({ filter, onChangeFilter }: QuestionsFiltersBadgeProps) {
  const badges = getFilterBadges(filter, onChangeFilter);

  if (!badges.length) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <li
          key={badge.id}
          className="flex items-center gap-1 rounded-full bg-primary-soft py-1 pl-3 pr-1.5 text-xs font-medium text-primary-soft-foreground ring-1 ring-inset ring-primary/14 animate-in fade-in-0 zoom-in-95"
        >
          <span>{badge.label}</span>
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
  );
}
