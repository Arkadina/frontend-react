import { cn } from "@/lib/utils";
import type { Question } from "@/types";

type QuestionAnswerDisplayProps = {
  question: Question;
  isAnswered: boolean;
  answer: number | string | null | undefined;
  isCorrect: boolean;
};

const getLetter = (index: number) => String.fromCharCode(65 + index);

export default function ListStatsObjectiveDisplay({
  question,
  isAnswered,
  answer,
  isCorrect,
}: QuestionAnswerDisplayProps) {
  const optionCount = Math.max(question.alternatives?.length ?? 0, 5);
  const selectedOption = typeof answer === "number" ? answer : Number(answer ?? NaN);

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: optionCount }, (_, optIndex) => {
        const isCorrectOption = optIndex === question.correct_answer;
        const isSelectedOption = !Number.isNaN(selectedOption) && optIndex === selectedOption;

        return (
          <div
            key={optIndex}
            title={`Opção ${getLetter(optIndex)}`}
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold transition-all",
              !isAnswered && "bg-muted text-muted-foreground",
              isAnswered && isCorrectOption && "bg-success text-success-foreground",
              isAnswered && isSelectedOption && !isCorrect && "bg-destructive text-destructive-foreground",
              isAnswered && !isCorrectOption && !(isSelectedOption && !isCorrect) && "bg-muted text-muted-foreground",
            )}
          >
            {isSelectedOption && !isCorrect && !isCorrectOption ? "×" : getLetter(optIndex)}
          </div>
        );
      })}
    </div>
  );
}
