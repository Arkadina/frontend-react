import { cn } from "@/lib/utils";

export type PreviousQuestionType = {
  answer: number | null;
  answer_text: string | null;
  duration_time: number;
};

export type QuestionMeta = {
  id: number;
  exam_question_number: number;
  type: "objective" | "dissertative";
};

type ExamLeftBarProps = {
  questions: QuestionMeta[];
  previousQuestions: Record<number, PreviousQuestionType>;
  currentQuestionIndex: number;
  handleSpecificQuestion: (index: number) => void;
};

export default function ExamLeftBar({
  questions,
  previousQuestions,
  currentQuestionIndex,
  handleSpecificQuestion,
}: ExamLeftBarProps) {
  function isQuestionAnswered(question: QuestionMeta, answer?: PreviousQuestionType) {
    if (question.type === "dissertative") {
      return !!answer?.answer_text?.trim();
    }

    return answer?.answer !== null && answer?.answer !== undefined;
  }

  const answeredCount = questions.filter((question) =>
    isQuestionAnswered(question, previousQuestions[question.id]),
  ).length;

  return (
    <nav aria-label="Questões do simulado" className="w-full rounded-xl border border-border bg-card">
      <div className="flex items-baseline justify-between gap-3 px-4 pb-3 pt-4">
        <h2 className="text-sm font-semibold">Questões</h2>
        <p className="text-sm tabular-nums text-muted-foreground">
          {answeredCount} de {questions.length} respondidas
        </p>
      </div>

      <div className="grid max-h-28 grid-cols-[repeat(auto-fill,minmax(2rem,1fr))] gap-1.5 overflow-y-auto px-4 py-1 lg:max-h-[calc(100dvh-14rem)]">
        {questions.map((question, index) => {
          const isAnswered = isQuestionAnswered(question, previousQuestions[question.id]);
          const isCurrent = index === currentQuestionIndex;
          return (
            <button
              key={question.id ?? index}
              type="button"
              onClick={() => handleSpecificQuestion(index)}
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Questão ${question.exam_question_number}, ${isAnswered ? "respondida" : "não respondida"}`}
              className={cn(
                "flex h-8 items-center justify-center rounded-md border border-transparent text-xs font-medium tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/40",
                isAnswered
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-muted text-muted-foreground hover:text-foreground",
                isCurrent && "border-foreground ring-1 ring-foreground",
              )}
            >
              {question.exam_question_number}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <Legend className="bg-primary">Respondida</Legend>
        <Legend className="border border-border bg-muted">Em branco</Legend>
        <Legend className="border-2 border-foreground">Atual</Legend>
      </div>
    </nav>
  );
}

function Legend({ className, children }: { className: string; children: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-sm", className)} />
      {children}
    </span>
  );
}
