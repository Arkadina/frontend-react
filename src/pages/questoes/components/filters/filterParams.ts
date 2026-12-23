import type { Option } from "@/components/ui/multiselect";
import { InstitutionList } from "@/constants/institutions";
import type { Filter, QuestionOrder } from "@/utils/fetchQuestions";

import {
  defaultFilter,
  difficulties,
  origins,
  QUESTION_STATUS,
} from "@/pages/questoes/components/filters/filterOptions";

// O estado da lista (filtros, página, ordem) mora na URL: dá para recarregar,
// voltar e compartilhar uma busca sem perder nada.

export const PAGE_SIZES = [5, 10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

export const ORDER_OPTIONS: { value: QuestionOrder; label: string }[] = [
  { value: "year_desc", label: "Mais novas" },
  { value: "year_asc", label: "Mais antigas" },
  { value: "newest", label: "Adicionadas por último" },
  { value: "oldest", label: "Adicionadas primeiro" },
];
/** Sempre há uma ordem: sem ela o banco pode repetir ou pular questões entre páginas. */
export const DEFAULT_ORDER: QuestionOrder = "year_desc";

export type ListState = {
  filter: Filter;
  /** Página atual, começando em 0 (na URL começa em 1). */
  page: number;
  pageSize: number;
  order: QuestionOrder;
};

const labelFrom = (options: Option[]) => (value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

/** Filtros de múltipla escolha: nome na URL e como achar o rótulo (padrão: o próprio valor). */
const OPTION_PARAMS = [
  { key: "origin", param: "origem", label: labelFrom(origins) },
  { key: "subject", param: "disciplina" },
  { key: "category", param: "assunto" },
  { key: "subcategory", param: "subassunto" },
  { key: "institution", param: "instituicao", label: (value: string) => InstitutionList[value]?.label ?? value },
  { key: "year", param: "ano" },
  { key: "difficulty", param: "dificuldade", label: labelFrom(difficulties) },
  { key: "examBoard", param: "banca" },
  { key: "position", param: "cargo" },
  { key: "level", param: "nivel" },
  { key: "educationField", param: "area" },
] as const satisfies readonly { key: keyof Filter; param: string; label?: (value: string) => string }[];

const FLAG_PARAMS = [
  { key: "isObjective", param: "objetivas" },
  { key: "isDissertative", param: "dissertativas" },
  { key: "isInvalid", param: "sem_anuladas" },
  { key: "excludeFromExam", param: "sem_simulados" },
  { key: "isFromUserLists", param: "sem_minhas_listas" },
] as const satisfies readonly { key: keyof Filter; param: string }[];

export function parseListState(params: Pick<URLSearchParams, "get" | "getAll">): ListState {
  const filter: Filter = { ...defaultFilter, search: params.get("search")?.trim() ?? "" };

  for (const field of OPTION_PARAMS) {
    const values = [...new Set(params.getAll(field.param))].filter(Boolean);
    const label = "label" in field ? field.label : (value: string) => value;
    if (values.length) filter[field.key] = values.map((value) => ({ value, label: label(value) }));
  }
  for (const { key, param } of FLAG_PARAMS) {
    filter[key] = params.get(param) === "1";
  }

  const status = params.getAll("status");
  filter.userQuestionStatus = QUESTION_STATUS.map(({ value }) => value).filter((value) => status.includes(value));

  const page = Number(params.get("pagina"));
  const pageSize = Number(params.get("por_pagina"));

  return {
    filter,
    page: Number.isSafeInteger(page) && page > 0 ? page - 1 : 0,
    pageSize: PAGE_SIZES.find((size) => size === pageSize) ?? DEFAULT_PAGE_SIZE,
    order: ORDER_OPTIONS.find((option) => option.value === params.get("ordem"))?.value ?? DEFAULT_ORDER,
  };
}

/** Monta a query string; o que está no padrão fica de fora. */
export function serializeListState({ filter, page, pageSize, order }: ListState): string {
  const params = new URLSearchParams();

  if (filter.search?.trim()) params.set("search", filter.search.trim());
  for (const { key, param } of OPTION_PARAMS) {
    for (const option of filter[key] ?? []) params.append(param, option.value);
  }
  for (const { key, param } of FLAG_PARAMS) {
    if (filter[key]) params.set(param, "1");
  }
  for (const status of filter.userQuestionStatus) params.append("status", status);
  if (order !== DEFAULT_ORDER) params.set("ordem", order);
  if (pageSize !== DEFAULT_PAGE_SIZE) params.set("por_pagina", String(pageSize));
  if (page > 0) params.set("pagina", String(page + 1));

  return params.toString();
}
