import type { Question, UserList } from "@/types";
import { QuestionContainerObjective } from "@/pages/questoes/components/QuestionContainerObjective";
import { QuestionContainerDissertative } from "@/pages/questoes/components/dissertative/QuestionContainerDissertative";

type QuestionContainerProps = {
  question: Question;
  index?: number;
  list?: UserList | null;
  isAnswered?: boolean;
  answeredAlternative?: number | null;
  questionAnswer?: any | null;
};

export const QuestionContainer = ({
  question,
  index,
  list,
  isAnswered,
  answeredAlternative,
  questionAnswer,
}: QuestionContainerProps) => {
  if (question.type === "objective") {
    return (
      <QuestionContainerObjective
        question={question}
        list={list}
        index={index}
        isAnswered={isAnswered}
        answeredAlternative={answeredAlternative}
        questionAnswer={questionAnswer}
      />
    );
  }

  if (question.type === "dissertative") {
    return (
      <QuestionContainerDissertative
        question={question}
        list={list}
        index={index}
        isAnswered={isAnswered}
        answeredAlternative={answeredAlternative}
        questionAnswer={questionAnswer}
      />
    );
  }

  return null;
};
