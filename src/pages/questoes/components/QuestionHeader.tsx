import { Fragment } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import QuestionActions from "@/pages/questoes/components/QuestionActions";
import type { Question } from "@/types";

type QuestionHeaderProps = {
  question: Question;
  index?: number;
  setIsEditing: (isEditing: boolean) => void;
  isEditing: boolean;
};

const TYPE_LABELS: Record<string, string> = { objective: "Objetiva", dissertative: "Dissertativa" };

const filterHref = (param: string, value: string) => `/questoes?${new URLSearchParams({ [param]: value })}`;

export default function QuestionHeader({ question, index, setIsEditing, isEditing }: QuestionHeaderProps) {
  const topics = [
    { param: "disciplina", label: question.subject },
    { param: "assunto", label: question.category },
    { param: "subassunto", label: question.sub_category },
  ].filter((topic): topic is { param: string; label: string } => Boolean(topic.label));

  const details = [
    { label: "Ano", value: question.year },
    { label: "Banca", value: question.institution },
    { label: "Tipo", value: TYPE_LABELS[question.type] ?? question.type },
  ].filter((detail) => detail.value);

  return (
    <header>
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {typeof index === "number" && (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums text-muted-foreground">
              {index + 1}
            </span>
          )}
          <Link
            to={`/questoes/${question.id}`}
            title="Abrir a página da questão"
            className="shrink-0 rounded-md bg-primary px-2 py-0.5 text-xs font-semibold tabular-nums text-primary-foreground"
          >
            Q{question.id}
          </Link>

          {topics.length > 0 && (
            <nav aria-label="Assunto da questão" className="hidden min-w-0 items-center gap-1 text-sm sm:flex">
              {topics.map(({ param, label }, position) => (
                <Fragment key={param}>
                  {position > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
                  <Link
                    to={filterHref(param, label)}
                    title={`Ver questões de ${label}`}
                    className="max-w-44 truncate text-muted-foreground transition-colors hover:text-primary-soft-foreground"
                  >
                    {label}
                  </Link>
                </Fragment>
              ))}
            </nav>
          )}
        </div>

        <QuestionActions questionId={question.id} isEditing={isEditing} setIsEditing={setIsEditing} />
      </div>

      <dl className="flex flex-wrap items-center gap-x-5 gap-y-1 border-y border-border bg-muted/50 px-4 py-2 text-xs sm:px-6">
        {topics[0] && (
          <div className="flex gap-1.5 sm:hidden">
            <dt className="text-muted-foreground">Disciplina:</dt>
            <dd className="font-semibold">{topics[0].label}</dd>
          </div>
        )}
        {details.map(({ label, value }) => (
          <div key={label} className="flex min-w-0 gap-1.5">
            <dt className="text-muted-foreground">{label}:</dt>
            <dd className="truncate font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
