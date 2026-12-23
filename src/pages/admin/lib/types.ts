import type { Question } from "@/types";

export type ExamKind = "Objetiva" | "Dissertativa";

export const EXAM_KINDS: ExamKind[] = ["Objetiva", "Dissertativa"];

/** Row of `exams_series`: the "simulado" a student sees (e.g. FUVEST 2025 · 1ª fase). */
export type SeriesRow = {
  id: string;
  title: string | null;
  institution: string | null;
  type: string | null;
  year: number | null;
  stage: string | null;
  subjects: string[] | null;
  has_essay: boolean | null;
  is_visible: boolean | null;
  created_at: string;
};

/** Row of `exams`: one option inside a series, which owns the questions. */
export type ExamRow = {
  id: string;
  title: string;
  type: string | null;
  stage: string | null;
  year: number | null;
  institution: string | null;
  duration_time: number | null;
  total_questions: number | null;
  options: string[] | null;
  has_essay: boolean | null;
  is_private: boolean | null;
  is_visible: boolean | null;
  /** Questões conferidas no admin: pontinho verde/âmbar na árvore. */
  is_reviewed: boolean;
  exam_series_id: string | null;
  created_at: string | null;
  /** How many rows `exams_questions` really has for this exam. */
  linked_questions: number;
};

export type SeriesInput = Omit<SeriesRow, "id" | "created_at">;
export type ExamInput = Omit<ExamRow, "id" | "created_at" | "linked_questions">;

export type Catalog = {
  series: SeriesRow[];
  exams: ExamRow[];
};

/** One row of `exams_questions` with its question. */
export type LinkedQuestion = {
  link_id: string;
  exam_question_number: number | null;
  question: Question;
};

/** Light shape used by the question search. */
export type QuestionHit = Pick<Question, "id" | "content" | "subject" | "category" | "institution" | "year" | "type">;

export type Selection =
  | { kind: "series"; id: string }
  | { kind: "exam"; id: string }
  | { kind: "new-series" }
  | { kind: "new-exam"; seriesId: string | null }
  | null;

export const emptySeries = (): SeriesInput => ({
  title: "",
  institution: null,
  type: "Objetiva",
  year: new Date().getFullYear(),
  stage: null,
  subjects: [],
  has_essay: false,
  is_visible: false,
});

/** A new exam starts with the series' data, so the admin only fills what differs. */
export const emptyExam = (series?: SeriesRow | null): ExamInput => ({
  title: series?.title ?? "",
  type: series?.type ?? "Objetiva",
  stage: series?.stage ?? null,
  year: series?.year ?? new Date().getFullYear(),
  institution: series?.institution ?? null,
  duration_time: null,
  total_questions: 0,
  options: [],
  has_essay: series?.has_essay ?? false,
  is_private: false,
  is_visible: false,
  is_reviewed: false,
  exam_series_id: series?.id ?? null,
});

/** Plain-text preview of a question's HTML content. */
export function plainText(html: string | null | undefined, max = 220) {
  if (!html) return "";
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
