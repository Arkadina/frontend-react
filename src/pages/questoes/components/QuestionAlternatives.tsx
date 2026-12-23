import { MathJax } from "better-react-mathjax";
import React, { useState } from "react";
import { ScissorsLineDashed, Check, X } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { isImageURL } from "@/utils/isImageURL";
import { singleChoiceModel } from "@/constants/alternatives";
import { Badge } from "@/components/ui/badge";

function QuestionAlternatives({
  question,
  selectedAlternative,
  setSelectedAlternative,
  isCorrectAnswer = null,
  correctAnswer = -1,
  showIfAnswered = false,
}: {
  question: any;
  selectedAlternative: number | null;
  setSelectedAlternative: (selectedAlternative: number | null) => any;
  isCorrectAnswer?: boolean | null;
  correctAnswer?: number;
  showIfAnswered?: boolean;
}) {
  const [removedAlternatives, setRemovedAlternatives] = useState<number[]>([]);

  function toggleRemoveAlternative(index: number) {
    setRemovedAlternatives((prev) => (prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]));
  }

  function renderAlternative(text: string) {
    const parts = text.split(/(%%.*?%%|__.*?__)/g);

    return parts.map((part, index) => {
      if (part.startsWith("%%") && part.endsWith("%%")) {
        return (
          <strong key={index} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith("__") && part.endsWith("__")) {
        return (
          <u key={index} className="underline underline-offset-2">
            {part.slice(2, -2)}
          </u>
        );
      }

      return <React.Fragment key={index}>{part}</React.Fragment>;
    });
  }

  return (
    <div className="flex flex-col gap-2 sm:gap-3">
      {question.alternatives.map((alternative: any, index: number) => {
        const isSelected = selectedAlternative === index;
        const isRemoved = removedAlternatives.includes(index);
        const isImage = isImageURL(alternative);
        const showFeedback = (isCorrectAnswer !== null && isCorrectAnswer !== undefined) || showIfAnswered;
        const isCorrectAlt = showFeedback && correctAnswer === index;
        const selectedCorrect = showFeedback && isSelected && isCorrectAnswer === true;
        const selectedIncorrect = showFeedback && isSelected && isCorrectAnswer === false;

        return (
          <div
            key={index}
            onClick={() => {
              if (!showFeedback && !isRemoved) setSelectedAlternative(index);
            }}
            className={cn(
              "relative flex w-full items-center gap-2 rounded-xl p-2.5 text-left transition-colors sm:gap-3 sm:p-3",
              !showFeedback && !isRemoved && "cursor-pointer hover:bg-primary-soft",
              showFeedback && "cursor-default",
              isSelected && !showFeedback && "hover:bg-primary-soft bg-primary-soft",
              isRemoved && "cursor-not-allowed bg-muted/40 opacity-50 line-through",
              selectedCorrect && "bg-success/10",
              selectedIncorrect && "bg-destructive/10",
              !isSelected && isCorrectAlt && "bg-success/10",
            )}
          >
            <button
              type="button"
              disabled={isRemoved || showFeedback}
              onClick={(e) => {
                e.stopPropagation();
                if (!showFeedback && !isRemoved) setSelectedAlternative(index);
              }}
              className={cn(
                "mr-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-all duration-200 sm:mr-1 sm:h-8 sm:w-8 sm:text-sm",
                isRemoved && "cursor-not-allowed opacity-50 line-through",
                !showFeedback && !isRemoved && "cursor-pointer",
                !showFeedback && isSelected && "bg-primary text-primary-foreground",
                !showFeedback &&
                  !isSelected &&
                  "border-border bg-background text-muted-foreground ring-1 ring-border/50 hover:bg-primary/10 hover:text-primary",
                selectedCorrect && "border-success bg-success text-success-foreground",
                selectedIncorrect && "border-destructive bg-destructive text-destructive-foreground",
                !isSelected && isCorrectAlt && "border-success bg-success text-success-foreground",
              )}
            >
              {singleChoiceModel[index]}
            </button>

            <div className="min-w-0 flex-1">
              {!isImage ? (
                <MathJax hideUntilTypeset="first">
                  <span
                    className={cn(
                      "text-[length:calc(0.875rem*var(--question-font-scale,1))] leading-relaxed sm:text-[length:calc(1rem*var(--question-font-scale,1))]",
                      selectedCorrect && "text-success",
                      selectedIncorrect && "text-destructive",
                      !isSelected && isCorrectAlt && "text-success",
                      !showFeedback && "text-foreground/90",
                    )}
                  >
                    {renderAlternative(alternative)}
                  </span>
                </MathJax>
              ) : (
                <motion.img
                  src={alternative}
                  alt={`Alternativa ${singleChoiceModel[index]}`}
                  className="max-h-40 max-w-full rounded-md object-contain sm:max-h-48"
                  whileHover={{ scale: isRemoved ? 1 : 1.03 }}
                />
              )}
            </div>

            {showFeedback && (
              <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
                {isSelected && isCorrectAnswer === true && (
                  <Badge className="inline-flex items-center gap-1 rounded-full bg-success px-1.5 py-0.5 text-xs font-medium text-success-foreground sm:px-2 sm:text-xs">
                    <Check className="h-3 w-3" />
                    <span className="hidden sm:inline">Correta</span>
                  </Badge>
                )}

                {isSelected && isCorrectAnswer === false && (
                  <Badge className="inline-flex items-center gap-1 rounded-full bg-destructive px-1.5 py-0.5 text-xs font-medium text-destructive-foreground sm:px-2 sm:text-xs">
                    <X className="h-3 w-3" />
                    <span className="hidden sm:inline">Sua resposta</span>
                    <span className="sm:hidden">Sua</span>
                  </Badge>
                )}

                {!isSelected && isCorrectAlt && (
                  <Badge className="inline-flex items-center gap-1 rounded-full bg-success px-1.5 py-0.5 text-xs font-medium text-success-foreground sm:px-2 sm:text-xs">
                    <Check className="h-3 w-3" />
                    <span className="hidden sm:inline">Correta</span>
                  </Badge>
                )}
              </div>
            )}

            <button
              type="button"
              aria-label={isRemoved ? "Restaurar alternativa" : "Eliminar alternativa"}
              onClick={(e) => {
                e.stopPropagation();
                toggleRemoveAlternative(index);

                if (selectedAlternative === index) {
                  setSelectedAlternative(null);
                }
              }}
              className={cn(
                "ml-0.5 shrink-0 rounded-full p-1.5 transition-colors sm:ml-1",
                isRemoved
                  ? "text-destructive hover:bg-destructive/10"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              title={isRemoved ? "Restaurar alternativa" : "Eliminar alternativa"}
            >
              <ScissorsLineDashed className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default QuestionAlternatives;
