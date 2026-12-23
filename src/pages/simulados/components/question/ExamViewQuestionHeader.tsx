import type { Question } from "@/types";
import QuestionActions from "@/pages/questoes/components/QuestionActions";

type QuestionContainerProps = {
  question: Question;
  index?: number;
};

export default function ExamViewQuestionHeader({ question, index }: QuestionContainerProps) {
  return (
    <section>
      <div className="flex items-center justify-between gap-4 px-3 py-2">
        {/* Left — Progresso */}
        <div className="flex items-center gap-4">
          {/* Número da questão */}
          {typeof index === "number" && (
            <span className="text-2xl font-semibold text-primary leading-none">{index + 1}</span>
          )}

          {/* Meta discreta */}
          {(question.institution || question.year) && (
            <>
              <span className="h-4 w-px bg-muted-foreground/40" />
              <span className="text-xs text-foreground">
                {question.institution}
                {question.institution && question.year && <span className="mx-1">•</span>}
                {question.year}
              </span>
            </>
          )}
        </div>

        {/* Right — Ações essenciais */}
        <QuestionActions questionId={question.id} />
      </div>
    </section>
  );
}
