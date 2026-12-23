import contentStyle from "@/pages/questoes/components/styles.module.css";

import { useMemo, useState } from "react";
import { MathJax } from "better-react-mathjax";
import { marked } from "marked";
import DOMPurify from "dompurify";

import type { Question, UserList } from "@/types";
import QuestionHeader from "@/pages/questoes/components/QuestionHeader";
import EditContentQuestion from "@/pages/questoes/components/edit/EditContentQuestion";
import EditQuestionProperties from "@/pages/questoes/components/edit/EditQuestionProperties";
import DissertativeAnswerInput from "@/pages/questoes/components/dissertative/DissertativeAnswerInput";
import QuestionFooter from "@/pages/questoes/components/footer/QuestionFooter";

type QuestionContainerProps = {
  question: Question;
  index?: number;
  list?: UserList | null;
  isAnswered?: boolean;
  answeredAlternative?: number | null;
  questionAnswer?: any | null;
};

export const QuestionContainerDissertative = ({ question, index, list, questionAnswer }: QuestionContainerProps) => {
  const content = useMemo(() => marked(question.content), [question.content]);
  const sanitizedHtml = useMemo(() => ({ __html: DOMPurify.sanitize(content as string) }), [content]);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  const isObjective = question.type === "objective";

  return (
    <article className="w-full overflow-hidden rounded-xl border border-border bg-card">
      {/* Header */}
      <QuestionHeader question={question} index={index} setIsEditing={setIsEditing} isEditing={isEditing} />
      {/* Content */}
      <div className="px-4 py-4 sm:px-6">
        {isEditing && (
          <EditContentQuestion
            content={content}
            question={question}
            isEditing={isEditing}
            setIsEditing={setIsEditing}
          />
        )}
        {!isEditing && (
          <MathJax>
            <div className={contentStyle.content} dangerouslySetInnerHTML={sanitizedHtml} key={question.id} />
          </MathJax>
        )}

        {!isObjective && <DissertativeAnswerInput question={question} list={list} answer={questionAnswer} />}

        {isEditing && <EditQuestionProperties question={question} />}
      </div>

      {/* Footer */}
      <QuestionFooter questionId={question.id} />
    </article>
  );
};
