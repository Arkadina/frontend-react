import { MathJax } from "better-react-mathjax";
import { AlertTriangle, CheckIcon } from "lucide-react";
import DOMPurify from "dompurify";

import XpGained from "@/components/shared/XpGained";
import type { XpGain } from "@/utils/xp";

function AnswerModelResponse({
  isCorrect,
  modelResponse,
  modelScore,
  id,
  xpGained,
}: {
  isCorrect: boolean | null;
  modelResponse: string | null;
  modelScore: number | null;
  id: number;
  xpGained: XpGain[];
}) {
  const correct = isCorrect === true;
  const sanitizedModelResponse = modelResponse ? DOMPurify.sanitize(modelResponse) : null;

  return (
    <div
      className={`overflow-hidden rounded-xl border ${correct ? "border-success/25 bg-success/5" : "border-destructive/25 bg-destructive/5"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${correct ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
          >
            {correct ? <CheckIcon className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          </div>

          <div className="min-w-0">
            <p className={`text-sm font-semibold ${correct ? "text-success" : "text-destructive"}`}>
              {correct ? "Resposta correta" : "Resposta precisa de atenção"}
            </p>

            <p className="text-xs text-muted-foreground">
              {modelScore !== null && modelScore !== undefined
                ? `Avaliação: ${modelScore}/10`
                : "Resposta avaliada pelo modelo"}
            </p>
          </div>
        </div>
        <XpGained gained={xpGained} />
      </div>

      {sanitizedModelResponse && (
        <div className="border-t border-border/60 bg-card px-4 py-4 sm:px-5 sm:py-5">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
              ✦
            </div>

            <div>
              <p className="text-sm font-semibold text-foreground">Avaliação da resposta</p>
              <p className="text-xs text-muted-foreground">Análise gerada pela IA</p>
            </div>
          </div>

          <div className="px-0 text-sm leading-7 text-foreground/90 sm:px-2">
            <MathJax>
              <div
                className="prose max-w-none text-sm text-foreground/90 dark:prose-invert sm:text-base"
                dangerouslySetInnerHTML={{ __html: sanitizedModelResponse }}
                key={id}
              />
            </MathJax>
          </div>
        </div>
      )}
    </div>
  );
}

export default AnswerModelResponse;
