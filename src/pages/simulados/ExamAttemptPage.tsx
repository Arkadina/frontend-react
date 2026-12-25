import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useRefreshXp } from "@/hooks/user/useXp";
import { useUserStore } from "@/providers/UserStoreProvider";
import type { Question } from "@/types";
import { type ExamAttemptExtendedType, ExamAttemptTypeStatus } from "@/types/exam";
import { createClient } from "@/utils/supabase/client";
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import ExamQuestionContainer from "@/pages/simulados/components/question/ExamQuestionContainer";
import { toast } from "sonner";
import { useQuestionTimer } from "@/pages/simulados/components/useQuestionTimer";
import ExamLeftBar, {
  type PreviousQuestionType,
  type QuestionMeta,
} from "@/pages/simulados/components/attempt/ExamLeftBar";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

// Responsabilidades:
// - useQuestionTimer: tempo da questão, pausa/retomada e persistência do timer.
// - ExamAttemptPage: resposta objetiva (selectedAlternative), dissertativa (answerText)
//   e gravação em exams_answers.

function ExamAttemptPage() {
  const { id, attempt: attemptId } = useParams() as { id: string; attempt: string };
  const user = useUserStore((state) => state.user);
  const [examAttempt, setExamAttempt] = useState<ExamAttemptExtendedType | null>(null);
  const [selectedAlternative, setSelectedAlternative] = useState<number | null>(null);
  const [answerText, setAnswerText] = useState("");

  const [questionsMeta, setQuestionsMeta] = useState<QuestionMeta[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [questionCache, setQuestionCache] = useState<Record<number, Question>>({});
  const [previousQuestions, setPreviousQuestions] = useState<Record<number, PreviousQuestionType>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answersLoaded, setAnswersLoaded] = useState(false);
  const questionRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();
  const refreshXp = useRefreshXp();
  const navigate = useNavigate();

  // Chaves do localStorage
  const selectedAlternativeKey = (questionId: number) => `exam:${attemptId}:question:${questionId}:selectedAlternative`;
  const answerTextKey = (questionId: number) => `exam:${attemptId}:question:${questionId}:answerText`;

  const currentQuestionId = questionsMeta[currentQuestionIndex]?.id ?? null;

  const currentQuestionDuration =
    currentQuestionId !== null ? (previousQuestions[currentQuestionId]?.duration_time ?? 0) : 0;

  const { durationTime, finalize } = useQuestionTimer({
    attemptId,
    questionId: currentQuestionId,
    initialDurationTime: currentQuestionDuration,
  });

  // TODO: tratar o cenário sem conexão com a internet.

  // Carrega a tentativa, as questões (questionsMeta) e as respostas já salvas.
  useEffect(() => {
    (async () => {
      if (user) {
        const { data: examAttemptData } = await supabase
          .from("exams_attempts")
          .select("*, ...exams(title, stage, total_questions)")
          .eq("id", attemptId)
          .single();

        if (examAttemptData?.status == ExamAttemptTypeStatus.FINISHED) {
          navigate("/");
          return;
        }

        setExamAttempt(examAttemptData as ExamAttemptExtendedType | null);

        const [{ data: questionsMeta }, { data: examsAnswers }] = await Promise.all([
          supabase
            .from("exams_questions")
            .select("question_id, exam_question_number, questions (id, type)")
            .eq("exam_id", id)
            .order("exam_question_number", { ascending: true }),
          supabase
            .from("exams_answers")
            .select("question_id, answer, answer_text, duration_time")
            .eq("exam_attempt_id", attemptId)
            .eq("user_id", user?.id),
        ]);

        setQuestionsMeta(
          (questionsMeta ?? []).map((question) => ({
            id: question.question_id,
            exam_question_number: question.exam_question_number,
            type: question.questions?.type ?? "objective",
          })) as QuestionMeta[],
        );

        if (questionsMeta && examsAnswers) {
          const mapped: Record<number, PreviousQuestionType> = {};

          questionsMeta.forEach((question) => {
            if (question.question_id === null) return;
            mapped[question.question_id] = {
              answer: null,
              answer_text: null,
              duration_time: 0,
            };
          });

          examsAnswers.forEach((a) => {
            mapped[a.question_id] = {
              answer: a.answer,
              answer_text: a.answer_text,
              duration_time: a.duration_time ?? 0,
            };
          });

          setPreviousQuestions(mapped);
          setAnswersLoaded(true);
        }
      }

      // TODO: exibir toast de erro quando as consultas falharem.
    })();
  }, [user]);

  // Carrega a questão atual (do cache ou do banco).
  useEffect(() => {
    if (!questionsMeta.length || !answersLoaded) return;

    const questionId = questionsMeta[currentQuestionIndex].id;

    if (questionCache[questionId]) {
      const question = questionCache[questionId];

      setCurrentQuestion(question);
      loadQuestionAnswer(questionId, question.type);

      return;
    }

    prefetchNextQuestions(currentQuestionIndex);

    (async () => {
      const { data } = await supabase.from("questions").select("*").eq("id", questionId).single();

      if (!data) return;

      const question = data as Question;

      setQuestionCache((prev) => ({
        ...prev,
        [questionId]: question,
      }));

      setCurrentQuestion(question);
      loadQuestionAnswer(questionId, question.type);
    })();
  }, [currentQuestionIndex, questionsMeta, answersLoaded]);

  async function prefetchNextQuestions(startIndex: number, count = 5) {
    const nextMetas = questionsMeta.slice(startIndex + 1, startIndex + 1 + count);
    const idsToFetch = nextMetas.map((q) => q.id).filter((id) => !questionCache[id]);

    if (!idsToFetch.length) return;

    const { data } = await supabase.from("questions").select("*").in("id", idsToFetch);

    if (!data) return;

    setQuestionCache((prev) => {
      const updated = { ...prev };
      data.forEach((question) => {
        updated[question.id] = question as Question;
      });
      return updated;
    });
  }

  function handleSelectAlternative(value: number | null) {
    setSelectedAlternative(value);

    if (!currentQuestion) return;

    const questionId = questionsMeta[currentQuestionIndex].id;
    const key = selectedAlternativeKey(questionId);

    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value.toString());
    }
  }

  function handleAnswerTextChange(value: string) {
    setAnswerText(value);

    if (!currentQuestion) return;

    const questionId = questionsMeta[currentQuestionIndex].id;

    if (value.trim()) {
      localStorage.setItem(answerTextKey(questionId), value);
    } else {
      localStorage.removeItem(answerTextKey(questionId));
    }
  }

  // TODO: ao sair da questão, pausar a tentativa e remover o timer do localStorage;
  // ao entrar, voltar o estado para "em andamento".
  // TODO: se a tentativa já foi realizada, mostrar as estatísticas (botão para estatísticas completas - premium).

  function loadQuestionAnswer(questionId: number, questionType: QuestionMeta["type"]) {
    if (questionType === "dissertative") {
      const stored = localStorage.getItem(answerTextKey(questionId));

      setAnswerText(stored ?? previousQuestions[questionId]?.answer_text ?? "");

      setSelectedAlternative(null);
      return;
    }

    const stored = localStorage.getItem(selectedAlternativeKey(questionId));

    setSelectedAlternative(stored !== null ? Number(stored) : (previousQuestions[questionId]?.answer ?? null));

    setAnswerText("");
  }

  async function handleSaveQuestionAttempt() {
    if (!currentQuestion) return;

    const questionId = questionsMeta[currentQuestionIndex].id;

    const elapsedSeconds = finalize();

    const isDiscursive = currentQuestion.type === "dissertative";
    const answer = isDiscursive ? null : selectedAlternative;
    const answer_text = isDiscursive ? answerText.trim() : null;

    const nextPreviousQuestionData: PreviousQuestionType = {
      answer,
      answer_text,
      duration_time: elapsedSeconds,
    };

    setPreviousQuestions((prev) => ({
      ...prev,
      [questionId]: nextPreviousQuestionData,
    }));

    if (!user) return;

    const { error } = await supabase.from("exams_answers").upsert(
      {
        answer,
        answer_text,
        duration_time: elapsedSeconds,
        question_id: questionId,
        exam_attempt_id: attemptId,
        user_id: user.id,
        updated_at: new Date().toISOString(),
        is_answered: isDiscursive ? answer_text !== null && answer_text.length > 0 : answer !== null,
      },
      {
        onConflict: "question_id,exam_attempt_id,user_id",
      },
    );

    if (error) {
      console.error("Erro ao salvar questão:", error);
      return;
    }

    localStorage.removeItem(selectedAlternativeKey(questionId));
    localStorage.removeItem(answerTextKey(questionId));
  }

  async function handleNextQuestion() {
    const isLastQuestion = currentQuestionIndex + 1 === questionsMeta.length;

    if (!isLastQuestion) {
      navigateTo(currentQuestionIndex + 1);
      return;
    }

    await handleSaveQuestionAttempt();

    const currentAnswer: PreviousQuestionType = {
      answer: currentQuestion?.type === "dissertative" ? null : selectedAlternative,
      answer_text: currentQuestion?.type === "dissertative" ? answerText.trim() : null,
      duration_time: durationTime,
    };

    const allQuestionsAnswered = questionsMeta.every((q) => {
      const question = q.id === currentQuestion?.id ? currentQuestion : questionCache[q.id];
      const answer = q.id === currentQuestion?.id ? currentAnswer : previousQuestions[q.id];

      if (!question) return false;

      if (question.type === "dissertative") {
        return !!answer?.answer_text?.trim();
      }

      return answer?.answer !== null && answer?.answer !== undefined;
    });

    if (allQuestionsAnswered) {
      await finishExamAttempt();
      return;
    }

    toast.error("Você ainda possui questões não respondidas.");
  }

  function handlePreviousQuestion() {
    navigateTo(currentQuestionIndex - 1);
  }

  function handleSpecificQuestion(index: number) {
    navigateTo(index);
  }

  usePageTitle("Simulado em andamento");

  const isNavigating = useRef(false);
  async function navigateTo(index: number) {
    if (isNavigating.current) return;
    isNavigating.current = true;

    try {
      const totalQuestions = examAttempt?.total_questions;
      if (!totalQuestions) return;
      if (index === currentQuestionIndex) return;
      if (index < 0 || index >= totalQuestions) return;

      await handleSaveQuestionAttempt();
      setCurrentQuestionIndex(index);
    } finally {
      isNavigating.current = false;
    }
  }

  async function finishExamAttempt() {
    if (!examAttempt) return;

    const { error } = await supabase
      .from("exams_attempts")
      .update({ status: ExamAttemptTypeStatus.FINISHED })
      .eq("id", attemptId);

    if (error) {
      console.error("Erro ao finalizar simulado:", error);
      toast.error("Não foi possível finalizar o simulado. Tente novamente.");
      return;
    }

    toast.success("Simulado finalizado com sucesso!");
    refreshXp();
    navigate(`/simulados/${id}/${attemptId}/resultado`);
  }

  useEffect(() => {
    questionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [currentQuestionIndex]);

  return (
    <div className="page-container flex flex-col gap-5 py-5 lg:flex-row lg:items-start">
      {/* Left bar */}

      {currentQuestion && questionsMeta && (
        <div className="w-full lg:sticky lg:top-20 lg:order-1 lg:w-72 lg:shrink-0">
          <ExamLeftBar
            questions={questionsMeta}
            previousQuestions={previousQuestions}
            currentQuestionIndex={currentQuestionIndex}
            handleSpecificQuestion={handleSpecificQuestion}
          />
        </div>
      )}

      {/* Question + Navigation */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {/* Question card */}
        <div ref={questionRef} className="flex-1">
          <AnimatePresence mode="wait">
            {currentQuestion && (
              <motion.div
                key={questionsMeta[currentQuestionIndex].id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.1, ease: "easeOut" }}
                className="h-full"
              >
                <ExamQuestionContainer
                  question={currentQuestion}
                  setSelectedAlternative={handleSelectAlternative}
                  selectedAlternative={selectedAlternative}
                  answerText={answerText}
                  setAnswerText={handleAnswerTextChange}
                  index={questionsMeta[currentQuestionIndex].exam_question_number}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom navigation */}
        <footer className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
          {/* Voltar */}
          <Button
            type="button"
            variant="ghost"
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
            className="h-10 px-3"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Anterior</span>
          </Button>

          {/* Progresso */}
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-xs font-medium tabular-nums text-muted-foreground">
              Questão <strong className="text-foreground">{currentQuestionIndex + 1}</strong> de {questionsMeta?.length}
            </span>

            <div className="h-1 w-24 overflow-hidden rounded-full bg-muted sm:w-36">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{
                  width: `${((currentQuestionIndex + 1) / questionsMeta.length) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Próxima / Finalizar */}
          <Button type="button" onClick={handleNextQuestion} className="h-10 px-4">
            {currentQuestionIndex + 1 === questionsMeta.length ? (
              <>
                <Check className="size-4" />
                Finalizar
              </>
            ) : (
              <>
                <span>Próxima</span>
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </footer>
      </div>
    </div>
  );
}

export default ExamAttemptPage;
