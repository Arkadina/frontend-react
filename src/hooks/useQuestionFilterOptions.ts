import { useQuery } from "@tanstack/react-query";

import type { Option } from "@/components/ui/multiselect";
import { InstitutionList } from "@/constants/institutions";
import { createClient } from "@/utils/supabase/client";
import { QUESTION_FIELD_FILTERS, type QuestionFieldFilterKey } from "@/utils/questionFilterFields";

/** Um assunto e seus subassuntos. */
export interface Category {
  category: string;
  subcategories: string[];
}

/** Uma disciplina e seus assuntos. */
export interface SubjectData {
  name: string;
  categories: Category[];
}

type OptionKey = QuestionFieldFilterKey | "institution" | "year" | "difficulty";

export type QuestionFilterOptions = Record<OptionKey, Option[]> & {
  /** Árvore disciplina > assunto > subassunto. */
  subjects: SubjectData[];
};

type RpcColumn = (typeof QUESTION_FIELD_FILTERS)[number]["column"] | "institution" | "year" | "difficulty";
type RpcResult = Partial<Record<RpcColumn, string[] | null>> & { subjects?: SubjectData[] | null };

const toOptions = (values: string[] | null | undefined, label: (value: string) => string = (value) => value) =>
  (values ?? []).map((value) => ({ value, label: label(value) }));

const EMPTY_OPTIONS = Object.fromEntries(
  [...QUESTION_FIELD_FILTERS.map(({ key }) => key), "institution", "year", "difficulty", "subjects"].map((key) => [
    key,
    [],
  ]),
) as unknown as QuestionFilterOptions;

async function fetchFilterOptions(): Promise<QuestionFilterOptions> {
  // Função criada em supabase/migrations/20261222000000_question_filter_options.sql.
  // Quando os tipos forem regenerados (database.types.ts), dá para tirar este cast.
  const { data, error } = await createClient().rpc("question_filter_options" as never);
  if (error) throw error;

  const result = (data ?? {}) as RpcResult;

  return {
    ...(Object.fromEntries(QUESTION_FIELD_FILTERS.map(({ key, column }) => [key, toOptions(result[column])])) as Record<
      QuestionFieldFilterKey,
      Option[]
    >),
    // A coluna guarda o código (ex.: "fuvest"); o nome bonito vem da lista de instituições, quando houver.
    institution: toOptions(result.institution, (value) => InstitutionList[value]?.label ?? value),
    year: toOptions(result.year),
    difficulty: toOptions(result.difficulty),
    subjects: result.subjects ?? [],
  };
}

/**
 * Opções dos filtros de questões (disciplina/assunto, banca, cargo, nível, área de formação,
 * instituição, ano e dificuldade),
 * tiradas das questões cadastradas: só aparece o que existe no banco.
 */
export function useQuestionFilterOptions() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["question-filter-options"],
    queryFn: fetchFilterOptions,
    staleTime: 60 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  return { options: data ?? EMPTY_OPTIONS, isLoading, isError };
}
