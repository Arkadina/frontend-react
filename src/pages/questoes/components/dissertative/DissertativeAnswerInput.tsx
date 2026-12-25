import { useState } from "react";
import { Loader2 } from "lucide-react";
import { marked } from "marked";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import type { Question, UserList } from "@/types";
import type { XpGain } from "@/utils/xp";

import AnswerModelResponse from "@/pages/questoes/components/dissertative/AnswerModelResponse";
import { AnswerExplanation } from "@/pages/questoes/components/dissertative/AnswerExplanation";
import { useCollectXp } from "@/hooks/user/useXp";
import { useUserStore } from "@/providers/UserStoreProvider";
import { toast } from "sonner";

type Answer = {
  answer_text?: string | null;
  model_answer?: string | null;
  model_score?: number | null;
  is_correct?: boolean | null;
  is_answered?: boolean | null;
};

type DissertativeAnswerInputProps = {
  question: Question;
  list?: UserList | null;
  answer?: Answer | null;
};

export default function DissertativeAnswerInput({ question, list, answer }: DissertativeAnswerInputProps) {
  const user = useUserStore((state) => state.user);
  const supabase = createClient();
  const collectXp = useCollectXp();
  const [xpGained, setXpGained] = useState<XpGain[]>([]);
  const [value, setValue] = useState(answer?.answer_text ?? "");
  const [modelResponse, setModelResponse] = useState<string | null>(answer?.model_answer ?? null);
  const [modelScore, setModelScore] = useState<number | null>(answer?.model_score ?? null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(answer?.is_correct ?? null);
  const [submitted, setSubmitted] = useState(answer?.is_answered ?? false);
  const [isLoading, setIsLoading] = useState(false);
  const [answerExplanation, setAnswerExplanation] = useState<string | null>(
    answer?.is_answered && question.answer_explanation ? question.answer_explanation : null,
  );

  const handleSubmit = async () => {
    const trimmedValue = value.trim();
    if (!trimmedValue || isLoading) return;

    setIsLoading(true);

    if (user?.plan_type === "free") {
      toast.error("Você deve ser premium para corrigir respostas com IA. Faça upgrade para utilizar este recurso.");
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("user-ia-answer", {
        body: {
          question_id: question.id,
          answer_text: trimmedValue,
          list_id: list?.id ?? null,
        },
      });

      if (error) {
        toast.error("Ocorreu um erro ao enviar sua resposta. Tente novamente.");
        setIsLoading(false);
        return;
      }

      const parsedModelAnswer = data.model_answer ? await marked(data.model_answer) : null;
      setModelResponse(parsedModelAnswer);
      setModelScore(data.model_score ?? null);
      setIsCorrect(data.is_correct ?? null);
      setAnswerExplanation(data.answer_explanation ?? null);
      setSubmitted(true);
      collectXp().then(setXpGained);
    } catch (error) {
      console.error("Erro ao enviar resposta:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-4 flex w-full flex-col gap-5">
      <div
        className={cn(
          "overflow-hidden rounded-xl border text-card-foreground transition-all duration-200",
          submitted
            ? isCorrect === true
              ? "border-success/30"
              : isCorrect === false
                ? "border-destructive/30"
                : "border-border"
            : "border-border focus-within:ring-2 focus-within:ring-primary/10",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3 sm:px-5 sm:py-4 bg-muted">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Sua resposta</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Desenvolva seu raciocínio com clareza.</p>
          </div>
          <span className="shrink-0 text-xs font-medium text-muted-foreground">{value.length} caracteres</span>
        </div>

        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={submitted || isLoading}
          placeholder="Digite sua resposta aqui..."
          className={cn(
            "min-h-[100px] h-full w-full resize-none border-0 bg-transparent px-4 py-3 text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground/50 sm:min-h-[80px] sm:text-[15px]disabled:cursor-default disabled:opacity-100 [field-sizing:content]",
          )}
        />
      </div>

      {!submitted && (
        <div className="flex items-center">
          <Button
            type="button"
            disabled={!value.trim() || isLoading}
            onClick={handleSubmit}
            className="rounded-xl bg-primary px-6 text-primary-foreground hover:bg-primary/80"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Avaliando...
              </>
            ) : (
              "Responder"
            )}
          </Button>
        </div>
      )}

      {submitted && (
        <AnswerModelResponse
          id={question.id}
          isCorrect={isCorrect}
          modelResponse={modelResponse}
          modelScore={modelScore}
          xpGained={xpGained}
        />
      )}

      {answerExplanation && <AnswerExplanation content={answerExplanation} />}
    </div>
  );
}
