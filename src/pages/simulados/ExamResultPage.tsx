import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useParams } from "react-router-dom";

import ResultQuestionsList, { type ReviewFilter } from "@/pages/simulados/components/result/ResultQuestionsList";
import ResultQuestionView from "@/pages/simulados/components/result/ResultQuestionView";
import { usePageTitle } from "@/hooks/usePageTitle";
import ExamResultHeader from "@/pages/simulados/components/result/ExamResultHeader";
import PerformanceBreakdown from "@/pages/simulados/components/result/PerformanceBreakdown";
import HitMissRanking from "@/pages/simulados/components/result/HitMissRanking";
import QuestionMap from "@/pages/simulados/components/result/QuestionMap";
import {
  type Dimension,
  type GroupStats,
  computeGroups,
  computeOverall,
  getOutcome,
} from "@/pages/simulados/components/result/stats";

import { createClient } from "@/utils/supabase/client";

export type ExamQuestionAnswer = {
  answer: number | null;
  is_correct: boolean;
  is_answered: boolean;
  user_id: string;
  question_id: string;
  correct_answer: number;
  subject: string;
  category: string | null;
  sub_category: string | null;
  type: "objective" | "dissertative";
  alternatives: string[] | null;
  model_answer: string | null;
  model_score: number | null;
  answer_text?: string | null;
  duration_time?: number | null;
  exam_question_number?: number | null;
};

function ExamResultPage() {
  const { id: examID, attempt: attemptID } = useParams() as {
    id: string;
    attempt: string;
  };

  const supabase = useMemo(() => createClient(), []);

  const [exam, setExam] = useState<any>(null);
  const [examAnswers, setExamAnswers] = useState<ExamQuestionAnswer[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [attemptDate, setAttemptDate] = useState<string | null>(null);
  const [focusedGroup, setFocusedGroup] = useState<GroupStats | null>(null);
  const reviewRef = useRef<HTMLDivElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!examID || !attemptID) return;

    let cancelled = false;

    async function loadExam() {
      setIsLoading(true);

      try {
        // Independent queries: run them in parallel.
        const [examRes, answersRes, numbersRes] = await Promise.all([
          supabase.from("exams").select("*, exams_series (*)").eq("id", examID).single(),
          supabase
            .from("exams_answers")
            .select(
              `answer, answer_text, is_correct, is_answered, user_id, question_id, model_answer, model_score, duration_time,
                ...questions(
                  id,
                  correct_answer,
                  subject,
                  content,
                  category,
                  sub_category,
                  type,
                  alternatives,
                  institution,
                  year,
                  answer_explanation
                )
              `,
            )
            .eq("exam_attempt_id", attemptID),
          supabase.from("exams_questions").select("question_id, exam_question_number").eq("exam_id", examID),
        ]);

        if (cancelled) return;

        if (examRes.error) {
          console.error("Erro ao buscar exame:", examRes.error);
          return;
        }
        setExam(examRes.data);

        if (answersRes.error) {
          console.error("Erro ao buscar respostas:", answersRes.error);
          return;
        }

        // Attach the question number from the exam and keep the exam's order.
        const numbers = new Map<string, number>(
          (numbersRes.data ?? []).map((n: any) => [String(n.question_id), n.exam_question_number]),
        );
        const answers = ((answersRes.data as unknown as ExamQuestionAnswer[]) ?? [])
          .map((a) => ({ ...a, exam_question_number: numbers.get(String(a.question_id)) ?? null }))
          .sort((a, b) => (a.exam_question_number ?? Infinity) - (b.exam_question_number ?? Infinity));

        setExamAnswers(answers);
        setSelectedIndex(0);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadExam();

    return () => {
      cancelled = true;
    };
  }, [examID, attemptID, supabase]);

  /*
   * Attempt date (optional: the page works without it)
   */
  useEffect(() => {
    if (!attemptID) return;
    let cancelled = false;

    supabase
      .from("exams_attempts")
      .select("*")
      .eq("id", attemptID)
      .single()
      .then(({ data }) => {
        if (cancelled || !data) return;
        // exams_attempts não tem finished_at nem updated_at; a data exibida é a de criação.
        setAttemptDate(data.created_at);
      });

    return () => {
      cancelled = true;
    };
  }, [attemptID, supabase]);

  /*
   * STATS (computed client-side from the answers so every number on the page agrees)
   */
  const overall = useMemo(() => computeOverall(examAnswers), [examAnswers]);

  const groupsByDimension = useMemo<Record<Dimension, GroupStats[]>>(
    () => ({
      subject: computeGroups(examAnswers, "subject", overall.accuracy),
      category: computeGroups(examAnswers, "category", overall.accuracy),
      sub_category: computeGroups(examAnswers, "sub_category", overall.accuracy),
    }),
    [examAnswers, overall.accuracy],
  );

  const focusedIndexes = useMemo(() => (focusedGroup ? new Set(focusedGroup.indexes) : null), [focusedGroup]);

  const questions = examAnswers;

  /*
   * REVIEW: filter + navigation
   */
  const [filter, setFilter] = useState<ReviewFilter>("all");
  // Bumped on every user navigation, so the first render doesn't scroll the page.
  const [navTick, setNavTick] = useState(0);

  const outcomes = useMemo(() => questions.map(getOutcome), [questions]);

  const counts = useMemo(() => {
    const c = { all: questions.length, correct: 0, wrong: 0, blank: 0, pending: 0 };
    outcomes.forEach((o) => c[o]++);
    return c;
  }, [outcomes, questions.length]);

  const visibleIndexes = useMemo(() => {
    if (filter === "all") return questions.map((_, i) => i);
    if (filter === "group") return focusedGroup?.indexes ?? [];
    return outcomes.reduce<number[]>((acc, o, i) => (o === filter ? (acc.push(i), acc) : acc), []);
  }, [filter, focusedGroup, outcomes, questions]);

  const position = visibleIndexes.indexOf(selectedIndex);

  const goTo = useCallback((index: number) => {
    setSelectedIndex(index);
    setNavTick((t) => t + 1);
  }, []);

  // From outside the list (map, rankings): leave the filter if it would hide the question.
  const handleSelectQuestion = useCallback(
    (index: number) => {
      if (index < 0 || index >= questions.length) return;
      if (!visibleIndexes.includes(index)) setFilter("all");
      goTo(index);
    },
    [questions.length, visibleIndexes, goTo],
  );

  const handleFilterChange = useCallback(
    (next: ReviewFilter) => {
      setFilter(next);
      const nextIndexes =
        next === "all"
          ? questions.map((_, i) => i)
          : next === "group"
            ? (focusedGroup?.indexes ?? [])
            : outcomes.reduce<number[]>((acc, o, i) => (o === next ? (acc.push(i), acc) : acc), []);
      if (nextIndexes.length && !nextIndexes.includes(selectedIndex)) setSelectedIndex(nextIndexes[0]);
      if (next !== "group" && filter === "group") setFocusedGroup(null);
    },
    [questions, focusedGroup, outcomes, selectedIndex, filter],
  );

  const handleSelectGroup = useCallback(
    (group: GroupStats) => {
      setFocusedGroup(group);
      setFilter("group");
      const firstMiss = group.indexes.find((i) => outcomes[i] === "wrong" || outcomes[i] === "blank");
      goTo(firstMiss ?? group.indexes[0] ?? 0);
    },
    [outcomes, goTo],
  );

  const handlePrev = useCallback(() => {
    if (position > 0) goTo(visibleIndexes[position - 1]);
  }, [position, visibleIndexes, goTo]);

  const handleNext = useCallback(() => {
    if (position >= 0 && position < visibleIndexes.length - 1) goTo(visibleIndexes[position + 1]);
  }, [position, visibleIndexes, goTo]);

  // Keep the review in view after navigating, without fighting the user's own scroll.
  useEffect(() => {
    if (navTick === 0 || !reviewRef.current) return;
    const isDesktop = window.matchMedia("(min-width: 1280px)").matches;
    const target = isDesktop ? reviewRef.current : document.getElementById("review-question");
    if (!target) return;
    const top = target.getBoundingClientRect().top;
    if (top < 64 || top > window.innerHeight * 0.5) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [navTick]);

  usePageTitle(exam?.title ? `Resultado: ${exam.title}` : "Resultado");

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-3 h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground" />
          <p className="text-sm font-medium text-muted-foreground">Carregando resultado...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="w-full">
      <div className="page-container flex flex-col gap-6 pb-12">
        <ExamResultHeader exam={exam} overall={overall} attemptDate={attemptDate} />
        {questions.length > 0 && (
          <>
            <PerformanceBreakdown
              groupsByDimension={groupsByDimension}
              overallAccuracy={overall.accuracy}
              onSelectGroup={handleSelectGroup}
            />
            <HitMissRanking groupsByDimension={groupsByDimension} onSelectGroup={handleSelectGroup} />
            <QuestionMap
              answers={questions}
              selectedIndex={selectedIndex}
              highlighted={filter === "group" ? focusedIndexes : null}
              onSelect={handleSelectQuestion}
            />
          </>
        )}

        {/* Review */}
        <section ref={reviewRef} className="scroll-mt-20">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Revisão das questões</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Veja o gabarito e a resolução de cada questão.
                <span className="hidden xl:inline"> Use ← e → para navegar.</span>
              </p>
            </div>
          </div>

          {questions.length === 0 ? (
            <div className="flex items-center justify-center rounded-xl border border-border bg-card p-10 text-center">
              <div>
                <p className="text-sm font-medium text-foreground">Nenhuma questão encontrada</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Não foi possível encontrar questões para esta tentativa.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 xl:h-[calc(100dvh-7rem)] xl:grid-cols-[320px_minmax(0,1fr)]">
              <ResultQuestionsList
                data={questions}
                visibleIndexes={visibleIndexes}
                selectedIndex={selectedIndex}
                filter={filter}
                counts={counts}
                groupLabel={focusedGroup?.label ?? null}
                onFilterChange={handleFilterChange}
                onSelect={goTo}
              />

              <div id="review-question" className="min-h-0 min-w-0 scroll-mt-20">
                <ResultQuestionView
                  question={questions[selectedIndex] ?? null}
                  position={position + 1}
                  count={visibleIndexes.length}
                  onPrev={handlePrev}
                  onNext={handleNext}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ExamResultPage;
