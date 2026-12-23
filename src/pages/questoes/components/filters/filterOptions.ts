import type { Option } from "@/components/ui/multiselect";
import type { Filter } from "@/utils/fetchQuestions";
import { emptyFieldFilters } from "@/utils/questionFilterFields";

// Os valores (`value`) precisam ser iguais aos gravados nas colunas da tabela `questions`,
// porque o filtro compara com `.in(coluna, valores)`.

export const difficulties: Option[] = [
  { value: "easy", label: "Fácil" },
  { value: "medium", label: "Média" },
  { value: "hard", label: "Difícil" },
];

export const origins: Option[] = [
  { value: "vestibular", label: "Vestibular" },
  { value: "concurso", label: "Concurso" },
];

/** Situação das questões para quem está estudando. O valor é o que o banco espera. */
export const QUESTION_STATUS: Option[] = [
  { value: "answered", label: "Respondidas" },
  { value: "unanswered", label: "Não respondidas" },
  { value: "correct", label: "Que acertei" },
  { value: "incorrect", label: "Que errei" },
];

export const defaultFilter: Filter = {
  difficulty: null,
  origin: null,
  institution: null,
  year: null,
  isObjective: false,
  isDissertative: false,
  isFromUserLists: false,
  userQuestionStatus: [],
  isInvalid: false,
  excludeFromExam: false,
  subject: null,
  category: null,
  subcategory: null,
  ...emptyFieldFilters,
};

/**
 * Muda um campo do filtro. "Excluir das minhas listas" e "Minhas questões" usam consultas diferentes
 * no banco e não funcionam juntos: ao ligar um, o outro é desligado.
 */
export function setFilterField<Key extends keyof Filter>(filter: Filter, key: Key, value: Filter[Key]): Filter {
  const next = { ...filter, [key]: value };
  if (key === "isFromUserLists" && value) next.userQuestionStatus = [];
  if (key === "userQuestionStatus" && (value as string[]).length) next.isFromUserLists = false;
  return next;
}
