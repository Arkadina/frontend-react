import { Check, X, ChevronDown, FileText, EllipsisVertical } from "lucide-react";
import { cn } from "@/lib/utils";

import type { QuestionsAnswerWithQuestion, UserList } from "@/types";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";

import ListQuestionActionDialog from "@/pages/listas/components/ListQuestionActionDialog";
import ListStatsObjectiveDisplay from "@/pages/listas/components/ListStatsObjectiveDisplay";
import ListStatsDiscursiveDisplay from "@/pages/listas/components/ListStatsDiscursiveDisplay";

function ListStats({
  list,
  questionsAnswers,
}: {
  list: UserList | null;
  questionsAnswers: QuestionsAnswerWithQuestion[];
}) {
  if (!questionsAnswers.length) return null;

  const total = questionsAnswers.length;
  const answered = questionsAnswers.filter((questionAnswer) => questionAnswer.is_answered).length;

  return (
    <Collapsible className={cn("w-full", "rounded-xl border border-border bg-card", "text-card-foreground")}>
      {/* Header */}
      <CollapsibleTrigger
        className={cn(
          "group flex w-full items-center justify-between",
          "rounded-xl px-4 py-4 sm:px-5",
          "transition-colors hover:bg-muted/50",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          {/* Icon */}
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center", "rounded-lg bg-muted")}>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>

          {/* Info */}
          <div className="min-w-0 text-left">
            <h3 className="text-sm font-semibold text-foreground">Questões respondidas</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {answered}/{total} respondidas
            </p>
          </div>
        </div>

        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground",
            "transition-transform duration-200",
            "group-data-open:rotate-180",
          )}
        />
      </CollapsibleTrigger>

      {/* Content */}
      <CollapsibleContent className="overflow-x-auto border-t border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30 text-left text-xs font-medium text-muted-foreground">
              <th className="whitespace-nowrap px-5 py-3">Questão</th>
              <th className="whitespace-nowrap px-5 py-3">Resultado</th>
              <th className="whitespace-nowrap px-5 py-3">Disciplina</th>
              <th className="whitespace-nowrap px-5 py-3">Gabarito</th>
              <th className="whitespace-nowrap px-5 py-3 text-right">Ação</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {questionsAnswers.map((questionAnswer, index) => {
              const isAnswered = questionAnswer.is_answered === true;
              const isCorrect = questionAnswer.is_correct === true;

              return (
                <tr key={questionAnswer.id} className={cn("transition-colors", "hover:bg-muted/30")}>
                  {/* Questão */}
                  <td className="px-5 py-3">
                    <span className="font-medium text-foreground">#{String(index + 1).padStart(2, "0")}</span>
                  </td>

                  {/* Resultado */}
                  <td className="px-5 py-3">
                    {isAnswered ? (
                      <span
                        className={cn(
                          "flex w-fit items-center gap-1.5",
                          "rounded-md px-2 py-1",
                          "text-xs font-medium",
                          isCorrect ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {isCorrect ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                        {isCorrect ? "Certa" : "Errada"}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Não respondida</span>
                    )}
                  </td>

                  {/* Disciplina */}
                  <td className="px-5 py-3">
                    <span className={cn("rounded-md bg-muted px-2 py-1", "text-xs font-medium text-muted-foreground")}>
                      {questionAnswer.question.subject || "Geral"}
                    </span>
                  </td>

                  {/* Gabarito */}
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      {questionAnswer.question.type === "dissertative" ? (
                        <ListStatsDiscursiveDisplay />
                      ) : (
                        <ListStatsObjectiveDisplay
                          question={questionAnswer.question}
                          answer={questionAnswer.answer}
                          isAnswered={isAnswered}
                          isCorrect={isCorrect}
                        />
                      )}
                    </div>
                  </td>

                  {/* Ação */}
                  <td className="px-5 py-3 text-right">
                    <ListQuestionActionDialog list={list} questionId={questionAnswer.question.id} idx={index}>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "h-9 w-9 rounded-lg",
                          "text-muted-foreground",
                          "hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <EllipsisVertical className="h-4 w-4" />
                        <span className="sr-only">Ações da questão</span>
                      </Button>
                    </ListQuestionActionDialog>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CollapsibleContent>
    </Collapsible>
  );
}

export default ListStats;
