import { useMemo } from "react";
import type { Question } from "@/types";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { MathJax } from "better-react-mathjax";

import contentStyle from "@/pages/questoes/components/styles.module.css";
import ExamViewQuestionAlternatives from "@/pages/simulados/components/question/ExamViewQuestionAlternatives";
import ExamViewQuestionHeader from "@/pages/simulados/components/question/ExamViewQuestionHeader";

export default function ExamViewQuestionContainer({ question, index }: { question: Question; index?: number }) {
  const sanitizedContent = useMemo(() => {
    const content = marked(question.content);
    return DOMPurify.sanitize(content as string);
  }, [question.content]);

  return (
    <div className="w-full rounded-xl border border-border bg-card p-4 sm:p-6">
      {/* Header */}
      <ExamViewQuestionHeader question={question} index={index} />
      {/* Content */}
      <div className="px-2">
        <MathJax dynamic>
          <div
            className={contentStyle.content + " text-foreground/85 prose"}
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />
        </MathJax>
        {question.type === "objective" && <ExamViewQuestionAlternatives question={question} />}
      </div>
    </div>
  );
}
