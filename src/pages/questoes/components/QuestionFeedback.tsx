import { singleChoiceModel } from "@/constants/alternatives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";

type QuestionFeedbackProps = {
  handleSubmitAnswer: () => void;
  isCorrectAnswer?: boolean | null;
  correctAnswer: number;
  isAnswered?: boolean;
  isSubmitting?: boolean;
};

export default function QuestionFeedback({
  handleSubmitAnswer,
  isCorrectAnswer = null,
  correctAnswer,
  isAnswered,
  isSubmitting = false,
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
        <div className="flex items-center gap-2">
          {isCorrectAnswer && (
            <Badge className="inline-flex items-center gap-1 rounded-full bg-success text-success-foreground px-3 py-1 text-xs">
              <Check className="h-3 w-3" />
              Correta
            </Badge>
          )}
          {!isCorrectAnswer && (
            <>
              <Badge className="inline-flex items-center gap-1 rounded-full bg-destructive text-destructive-foreground px-3 py-1 text-xs">
                <X className="h-3 w-3" />
                Incorreta
              </Badge>
              <span className="rounded-full text-sm text-foreground">
                Correta: <span className="ml-1 font-semibold">{singleChoiceModel[correctAnswer]}</span>
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
