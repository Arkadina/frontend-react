import type { QuestionFieldFilterKey } from "@/utils/questionFilterFields";

/**
 * Valores oficiais dos filtros de concurso. O texto precisa ser IGUAL ao gravado
 * na coluna da questão (exam_board, position, level, education_field), porque o
 * filtro compara com `.in(coluna, valores)`.
 */
export const QUESTION_FIELD_OPTIONS: Record<QuestionFieldFilterKey, string[]> = {
  examBoard: [
    "Cebraspe",
    "FGV",
    "FCC",
    "Vunesp",
    "Cesgranrio",
    "IBFC",
    "Quadrix",
    "Instituto AOCP",
    "Idecan",
    "Consulplan",
    "Fundatec",
    "IADES",
  ],
  position: [
    "Analista",
    "Técnico",
    "Auxiliar",
    "Agente",
    "Assistente",
    "Auditor",
    "Escrivão",
    "Delegado",
    "Perito",
    "Professor",
  ],
  level: ["Fundamental", "Médio", "Superior"],
  educationField: [
    "Administração",
    "Contabilidade",
    "Direito",
    "Economia",
    "Educação",
    "Engenharia",
    "Saúde",
    "Tecnologia da Informação",
  ],
};
