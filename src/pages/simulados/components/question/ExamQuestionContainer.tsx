import { useMemo } from "react";

import type { Question } from "@/types";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { MathJax } from "better-react-mathjax";

import contentStyle from "@/pages/questoes/components/styles.module.css";
import QuestionAlternatives from "@/pages/questoes/components/QuestionAlternatives";
import { ExamQuestionsInputDissertative } from "@/pages/simulados/components/question/ExamQuestionsInputDissertative";

function ExamQuestionContainer({
  question,
  index,
  selectedAlternative,
  setSelectedAlternative,
  answerText,
  setAnswerText,
}: {
  question: Question;
  index?: number;
  selectedAlternative: number | null;
  setSelectedAlternative: (value: number | null) => void;
  answerText: string;
  setAnswerText: (value: string) => void;
}) {
  const sanitizedContent = useMemo(() => {
    const content = marked(question.content);
    return DOMPurify.sanitize(content as string);
  }, [question.content]);

  // TODO: adicionar atalhos de teclado

  return (
    <div className="w-full rounded-xl border border-border bg-card p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center gap-4 py-2 px-2">
        {/* Número da questão */}

        <span className="text-2xl font-semibold text-primary leading-none">{index}</span>

        {/* Meta discreta */}
        {(question.institution || question.year) && (
          <>
            <span className="h-4 w-px bg-muted-foreground/40" />
            <span className="text-xs text-muted-foreground">
              {question.institution}
              {question.institution && question.year && <span className="mx-1">•</span>}
              {question.year}
            </span>
          </>
        )}
      </div>

      <div className="px-2">
        {/* Content */}
        <MathJax dynamic>
          <div
            className={contentStyle.content + " text-foreground prose"}
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />
        </MathJax>

        {/* Alternatives */}

        {question.type === "objective" && (
          <QuestionAlternatives
            question={question}
            selectedAlternative={selectedAlternative}
            setSelectedAlternative={setSelectedAlternative}
          />
        )}

        {question.type === "dissertative" && (
          <ExamQuestionsInputDissertative value={answerText} setValue={setAnswerText} />
        )}
        {/*  */}
      </div>

      {/* Footer */}
    </div>
  );
}

export default ExamQuestionContainer;
