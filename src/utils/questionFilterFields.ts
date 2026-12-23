/**
 * Question filters backed by free-text columns whose options come from the database
 * (`question_filter_options` RPC). Add a column here and it shows up in the filter UI,
 * the query, the selected-filter badges and the saved filters.
 */
export const QUESTION_FIELD_FILTERS = [
  { key: "examBoard", column: "exam_board", label: "Banca", placeholder: "Banca" },
  { key: "position", column: "position", label: "Cargo", placeholder: "Cargo" },
  { key: "level", column: "level", label: "Nível", placeholder: "Nível" },
  { key: "educationField", column: "education_field", label: "Área de formação", placeholder: "Área de formação" },
] as const;

export type QuestionFieldFilterKey = (typeof QUESTION_FIELD_FILTERS)[number]["key"];
export type QuestionFieldFilterColumn = (typeof QUESTION_FIELD_FILTERS)[number]["column"];

export const emptyFieldFilters = {
  examBoard: null,
  position: null,
  level: null,
  educationField: null,
} satisfies Record<QuestionFieldFilterKey, null>;
