import { singleChoiceModel } from "@/constants/alternatives";
import XpGained from "@/components/shared/XpGained";
import { Button } from "@/components/ui/button";
import type { XpGain } from "@/utils/xp";
import { Check, X } from "lucide-react";

type QuestionFeedbackProps = {
  handleSubmitAnswer: () => void;
  isCorrectAnswer?: boolean | null;
  correctAnswer: number;
  isAnswered?: boolean;
  isSubmitting?: boolean;
  xpGained: XpGain[];
};

export default function QuestionFeedback({
  handleSubmitAnswer,
  isCorrectAnswer = null,
  correctAnswer,
  isAnswered,
  isSubmitting = false,
  xpGained,
}: QuestionFeedbackProps) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 print:hidden">
      <Button onClick={handleSubmitAnswer} disabled={isSubmitting} className="px-6">
        Responder
      </Button>

      {isCorrectAnswer === null && isAnswered && (
        <span className="text-sm text-muted-foreground">Questão já respondida</span>
      )}

      {isCorrectAnswer !== null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {isCorrectAnswer ? (
            <span className="inline-flex items-center gap-1 font-semibold text-success">
              <Check className="size-4 shrink-0" strokeWidth={3} aria-hidden />
              Correta
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1 font-semibold text-destructive">
                <X className="size-4 shrink-0" strokeWidth={3} aria-hidden />
                Incorreta
              </span>
              <span className="text-muted-foreground">
                Resposta certa: <span className="font-semibold text-foreground">{singleChoiceModel[correctAnswer]}</span>
              </span>
            </>
          )}
          <XpGained gained={xpGained} />
        </div>
      )}
    </div>
  );
}
