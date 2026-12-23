import type { SupabaseClient } from "@supabase/supabase-js";
import { getRange } from "./getRange";
import type { Option } from "@/components/ui/multiselect";

const NUMBER_OF_QUESTIONS_TO_FETCH = 8;

export type Filter = {
  difficulty: Option[] | null;
  origin: Option[] | null;
  institution: Option[] | null;
  year: Option[] | null;
  isObjective: boolean;
  isDissertative: boolean;
  isFromUserLists: boolean;
  userQuestionStatus: string[];
  isInvalid: boolean;
  excludeFromExam: boolean;
  subject: Option[] | null;
  category: Option[] | null;
  subcategory: Option[] | null;
  examBoard?: Option[] | null;
  position?: Option[] | null;
  level?: Option[] | null;
  educationField?: Option[] | null;
  search?: string;
  onlyCount?: boolean;
};

/** Ordens aceitas pela lista de questões. Sem ordem, vale a do banco. */
export type QuestionOrder = "newest" | "oldest" | "year_desc" | "year_asc";

const ORDER_COLUMNS: Record<QuestionOrder, { column: string; ascending: boolean }> = {
  newest: { column: "id", ascending: false },
  oldest: { column: "id", ascending: true },
  year_desc: { column: "year", ascending: false },
  year_asc: { column: "year", ascending: true },
};

type FetchQuestionsParams = {
  supabase: SupabaseClient;
  page: number;
  /** Questões por página (padrão: 8). */
  pageSize?: number;
  order?: QuestionOrder;
} & Filter;

export async function fetchQuestions({
  supabase,
  page,
  pageSize = NUMBER_OF_QUESTIONS_TO_FETCH,
  order,
  onlyCount = false,
  difficulty,
  origin,
  institution,
  isDissertative,
  isObjective,
  year,
  isFromUserLists,
  userQuestionStatus,
  isInvalid: excludeInvalidQuestions,
  excludeFromExam,
  subject,
  category,
  subcategory,
  search,
  examBoard,
  position,
  level,
  educationField,
}: FetchQuestionsParams) {
  const select = onlyCount ? "id" : "*";
  const [from, to] = getRange(page, pageSize);

  // Observação: os filtros isFromUserLists e userQuestionStatus não funcionam juntos.
  let query;

  // isFromUserLists
  if (isFromUserLists) {
    query = supabase.from("questions_without_user_list").select(select, { count: "exact" });
  } else if (userQuestionStatus.length > 0) {
    query = supabase.from("user_unanswered_questions").select(select, { count: "exact" });

    if (userQuestionStatus.includes("answered")) {
      query = query.or("is_answered.is.true");
    }

    // Questões respondidas podem estar em listas, mas fora de lista sempre têm TRUE em questions_answer.
    if (userQuestionStatus.includes("unanswered")) {
      query = query.or("is_answered.is.null,is_answered.is.false");
    }

    // Considera o último is_correct marcado.
    const includesCorrect = userQuestionStatus.includes("correct");
    const includesIncorrect = userQuestionStatus.includes("incorrect");

    if (includesCorrect && includesIncorrect) {
      query = query.or("is_correct.is.true,is_correct.is.false");
    } else if (includesCorrect) {
      query = query.eq("is_correct", true);
    } else if (includesIncorrect) {
      query = query.eq("is_correct", false);
    }
  } else {
    query = supabase.from("questions").select(select, { count: "exact" });
  }

  const optionFilters: [column: string, options: Option[] | null | undefined][] = [
    ["difficulty", difficulty],
    ["origin", origin],
    ["institution", institution],
    ["year", year],
    ["subject", subject],
    ["category", category],
    ["sub_category", subcategory],
    ["exam_board", examBoard],
    ["position", position],
    ["level", level],
    ["education_field", educationField],
  ];

  for (const [column, options] of optionFilters) {
    if (options && options.length > 0) {
      query = query.in(
        column,
        options.map((option) => option.value),
      );
    }
  }

  const types: string[] = [];
  if (isObjective) types.push("objective");
  if (isDissertative) types.push("dissertative");
  if (types.length > 0) {
    query = query.in("type", types);
  }

  // "Excluir anuladas": tira só as marcadas como inválidas (is_invalid nulo continua).
  // Igual em backend/supabase/functions/_shared/fetchQuestions.ts.
  if (excludeInvalidQuestions) {
    query = query.not("is_invalid", "is", true);
  }

  if (excludeFromExam) {
    query = query.is("exam_id", null);
  }

  if (search?.trim()) {
    const normalizedSearch = search.trim().replace(/[%(),]/g, " ");
    query = query.or(`content.ilike.%${normalizedSearch}%,statement.ilike.%${normalizedSearch}%`);
  }

  if (order) {
    const { column, ascending } = ORDER_COLUMNS[order];
    // Desempata pelo id para a paginação não repetir nem pular questões.
    query = query.order(column, { ascending, nullsFirst: false });
    if (column !== "id") query = query.order("id", { ascending: false });
  }

  if (!onlyCount) {
    query = query.range(from, to);
  }

  const { data, count, error } = await query;

  if (error) throw error;

  return {
    data: data ?? [],
    count: count ?? 0,
  };
}
