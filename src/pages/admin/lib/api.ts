import { createClient } from "@/utils/supabase/client";
import type { Question } from "@/types";

import type {
  Catalog,
  ExamInput,
  ExamRow,
  LinkedQuestion,
  QuestionHit,
  SeriesInput,
  SeriesRow,
} from "@/pages/admin/lib/types";

const supabase = createClient();

export const adminKeys = {
  catalog: ["admin", "catalog"] as const,
  examQuestions: (examId: string) => ["admin", "exam-questions", examId] as const,
  examFiles: (examId: string) => ["admin", "exam-files", examId] as const,
};

function fail(error: { message?: string } | null, fallback: string): never {
  throw new Error(error?.message || fallback);
}

/* ------------------------------------------------------------------ */
/* Catalog                                                             */
/* ------------------------------------------------------------------ */

export async function fetchCatalog(): Promise<Catalog> {
  const [seriesResult, examsResult] = await Promise.all([
    // Mais recentes em cima.
    supabase.from("exams_series").select("*").order("created_at", { ascending: false }),
    supabase.from("exams").select("*, exams_questions(count)").order("created_at", { ascending: false }),
  ]);

  if (seriesResult.error) fail(seriesResult.error, "Não foi possível carregar as séries.");
  if (examsResult.error) fail(examsResult.error, "Não foi possível carregar as provas.");

  const exams: ExamRow[] = (examsResult.data ?? []).map(({ exams_questions, ...exam }) => ({
    ...exam,
    linked_questions: exams_questions?.[0]?.count ?? 0,
  }));

  return { series: (seriesResult.data ?? []) as SeriesRow[], exams };
}

/* ------------------------------------------------------------------ */
/* Series                                                              */
/* ------------------------------------------------------------------ */

export async function saveSeries(input: SeriesInput, id?: string): Promise<SeriesRow> {
  const query = id
    ? supabase.from("exams_series").update(input).eq("id", id)
    : supabase.from("exams_series").insert(input);

  const { data, error } = await query.select();
  if (error) fail(error, "Não foi possível salvar a série.");
  if (!data?.length) fail(null, "A série não foi salva: sem permissão de edição (RLS) ou ela não existe mais.");
  return data[0] as SeriesRow;
}

/** Copies the fields a series and its exams share to every exam of the series. */
export async function syncSeriesToExams(series: SeriesRow) {
  const { error } = await supabase
    .from("exams")
    .update({
      institution: series.institution,
      year: series.year,
      stage: series.stage,
      type: series.type,
      has_essay: series.has_essay,
    })
    .eq("exam_series_id", series.id);

  if (error) fail(error, "A série foi salva, mas as provas não foram sincronizadas.");
}

export async function deleteSeries(id: string) {
  const { error } = await supabase.from("exams_series").delete().eq("id", id);
  if (error) fail(error, "Não foi possível excluir a série.");
}

/* ------------------------------------------------------------------ */
/* Exams                                                               */
/* ------------------------------------------------------------------ */

export async function saveExam(input: ExamInput, id?: string): Promise<string> {
  const query = id ? supabase.from("exams").update(input).eq("id", id) : supabase.from("exams").insert(input);

  const { data, error } = await query.select("id");
  if (error) fail(error, "Não foi possível salvar a prova.");
  // An update blocked by RLS is not an error in PostgREST: it just touches 0 rows.
  if (!data?.length) fail(null, "A prova não foi salva: sem permissão de edição (RLS) ou ela não existe mais.");
  return data[0].id as string;
}

/** Moves exams into a series (or out of any series with `null`). */
export async function setExamsSeries(examIds: string[], seriesId: string | null) {
  const { error } = await supabase.from("exams").update({ exam_series_id: seriesId }).in("id", examIds);
  if (error) fail(error, "Não foi possível atualizar o vínculo da prova.");
}

export async function deleteExam(id: string) {
  // Check attempts first, so a blocked delete never leaves the exam without its questions.
  const { count, error: attemptsError } = await supabase
    .from("exams_attempts")
    .select("id", { count: "exact", head: true })
    .eq("exam_id", id);

  if (attemptsError) fail(attemptsError, "Não foi possível verificar as tentativas da prova.");
  if (count) fail({ message: `Essa prova já tem ${count} tentativa(s) de alunos. Oculte-a em vez de excluir.` }, "");

  const { error: linksError } = await supabase.from("exams_questions").delete().eq("exam_id", id);
  if (linksError) fail(linksError, "Não foi possível remover as questões da prova.");

  const { error } = await supabase.from("exams").delete().eq("id", id);
  if (error) fail(error, "Não foi possível excluir a prova.");

  // The exam is gone either way; leftover files are not worth failing the delete for.
  const files = await fetchExamFiles(id).catch(() => null);
  const paths = Object.values(files ?? {}).flatMap((file) => (file ? [file.path] : []));
  if (paths.length) await supabase.storage.from(EXAMS_BUCKET).remove(paths);
}

/* ------------------------------------------------------------------ */
/* Exam files (bucket "exams": {examId}/prova.pdf, {examId}/gabarito.pdf) */
/* ------------------------------------------------------------------ */

export const EXAMS_BUCKET = "exams";

export type ExamFileKind = "prova" | "gabarito";

export type ExamFile = {
  path: string;
  name: string;
  size: number | null;
  updatedAt: string | null;
};

export type ExamFiles = Record<ExamFileKind, ExamFile | null>;

const fileKind = (name: string): ExamFileKind | null =>
  name.startsWith("prova.") ? "prova" : name.startsWith("gabarito.") ? "gabarito" : null;

export async function fetchExamFiles(examId: string): Promise<ExamFiles> {
  const { data, error } = await supabase.storage.from(EXAMS_BUCKET).list(examId, { limit: 100 });
  if (error) fail(error, "Não foi possível listar os arquivos da prova.");

  const files: ExamFiles = { prova: null, gabarito: null };
  for (const object of data ?? []) {
    const kind = fileKind(object.name);
    if (!kind) continue;
    files[kind] = {
      path: `${examId}/${object.name}`,
      name: object.name,
      size: (object.metadata?.size as number | undefined) ?? null,
      updatedAt: object.updated_at ?? object.created_at ?? null,
    };
  }
  return files;
}

/** Uploads the file of a kind, replacing the current one (whatever its extension). */
export async function uploadExamFile(examId: string, kind: ExamFileKind, file: File, current: ExamFile | null) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "pdf";
  const path = `${examId}/${kind}.${extension}`;

  const { error } = await supabase.storage.from(EXAMS_BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type || undefined,
    cacheControl: "3600",
  });
  if (error) fail(error, "Não foi possível enviar o arquivo.");

  // A replacement with another extension leaves the old file behind: remove it.
  if (current && current.path !== path) await supabase.storage.from(EXAMS_BUCKET).remove([current.path]);
}

export async function removeExamFile(path: string) {
  const { error } = await supabase.storage.from(EXAMS_BUCKET).remove([path]);
  if (error) fail(error, "Não foi possível remover o arquivo.");
}

/** Short-lived link, so it works whether the bucket is public or private. */
export async function examFileUrl(path: string) {
  const { data, error } = await supabase.storage.from(EXAMS_BUCKET).createSignedUrl(path, 60 * 10);
  if (error || !data) fail(error, "Não foi possível abrir o arquivo.");
  return data.signedUrl;
}

/* ------------------------------------------------------------------ */
/* Exam questions                                                      */
/* ------------------------------------------------------------------ */

export async function fetchExamQuestions(examId: string): Promise<LinkedQuestion[]> {
  const { data, error } = await supabase
    .from("exams_questions")
    .select("id, exam_question_number, question:questions(*)")
    .eq("exam_id", examId)
    .order("exam_question_number", { ascending: true, nullsFirst: false })
    .order("id", { ascending: true });

  if (error) fail(error, "Não foi possível carregar as questões da prova.");

  return (data ?? [])
    .map((row) => {
      const question = Array.isArray(row.question) ? row.question[0] : row.question;
      if (!question) return null;
      return { link_id: row.id, exam_question_number: row.exam_question_number, question: question as Question };
    })
    .filter((row): row is LinkedQuestion => row !== null);
}

export async function linkQuestions(examId: string, questionIds: number[], firstNumber: number) {
  if (questionIds.length === 0) return;

  const { error } = await supabase.from("exams_questions").insert(
    questionIds.map((questionId, index) => ({
      exam_id: examId,
      question_id: questionId,
      exam_question_number: firstNumber + index,
    })),
  );

  if (error) fail(error, "Não foi possível vincular as questões.");
}

/** Links questions with an explicit number each (null leaves it unnumbered). */
export async function linkNumberedQuestions(examId: string, links: { questionId: number; number: number | null }[]) {
  if (links.length === 0) return;

  const { error } = await supabase.from("exams_questions").insert(
    links.map(({ questionId, number }) => ({
      exam_id: examId,
      question_id: questionId,
      exam_question_number: number,
    })),
  );

  if (error) fail(error, "Não foi possível vincular as questões.");
}

export async function unlinkQuestions(examId: string, questionIds: number[]) {
  const { error } = await supabase
    .from("exams_questions")
    .delete()
    .eq("exam_id", examId)
    .in("question_id", questionIds);
  if (error) fail(error, "Não foi possível remover as questões.");
}

export async function updateQuestionNumbers(updates: { linkId: string; number: number | null }[]) {
  const results = await Promise.all(
    updates.map(({ linkId, number }) =>
      supabase.from("exams_questions").update({ exam_question_number: number }).eq("id", linkId),
    ),
  );

  const failed = results.find((result) => result.error);
  if (failed?.error) fail(failed.error, "Não foi possível atualizar a numeração.");
}

/**
 * Copies question links of one exam into another, skipping the ones it already has.
 * With `questionIds`, copies only those; otherwise copies all of them.
 */
export async function copyExamQuestions(
  sourceExamId: string,
  targetExamId: string,
  questionIds?: number[],
): Promise<number> {
  let sourceQuery = supabase
    .from("exams_questions")
    .select("question_id, exam_question_number")
    .eq("exam_id", sourceExamId);
  if (questionIds?.length) sourceQuery = sourceQuery.in("question_id", questionIds);

  const [source, target] = await Promise.all([
    sourceQuery,
    supabase.from("exams_questions").select("question_id").eq("exam_id", targetExamId),
  ]);

  if (source.error) fail(source.error, "Não foi possível ler a prova de origem.");
  if (target.error) fail(target.error, "Não foi possível ler a prova de destino.");

  const existing = new Set((target.data ?? []).map((link) => link.question_id));
  const rows = (source.data ?? [])
    .filter((link) => !existing.has(link.question_id))
    .map((link) => ({ ...link, exam_id: targetExamId }));

  if (rows.length === 0) return 0;

  const { error } = await supabase.from("exams_questions").insert(rows);
  if (error) fail(error, "Não foi possível copiar as questões.");

  return rows.length;
}

export type QuestionSearch = {
  text: string;
  institution: string | null;
  year: string | null;
  subject: string | null;
};

export async function searchQuestions({ text, institution, year, subject }: QuestionSearch): Promise<QuestionHit[]> {
  let query = supabase
    .from("questions")
    .select("id, content, subject, category, institution, year, type")
    .order("id", { ascending: false })
    .limit(40);

  const trimmed = text.trim();

  // Comma separated ids ("123, 456") search by id; anything else searches the statement.
  if (/^\d+(\s*,\s*\d+)*$/.test(trimmed)) {
    query = query.in(
      "id",
      trimmed.split(",").map((id) => Number(id.trim())),
    );
  } else if (trimmed) {
    query = query.ilike("content", `%${trimmed}%`);
  }

  if (institution) query = query.eq("institution", institution);
  if (year) query = query.eq("year", year);
  if (subject) query = query.eq("subject", subject);

  const { data, error } = await query;
  if (error) fail(error, "Não foi possível buscar questões.");
  return (data ?? []) as QuestionHit[];
}
