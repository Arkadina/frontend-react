import { Play } from "lucide-react";
import { Link } from "react-router-dom";

import InstitutionLogo from "@/components/shared/InstitutionLogo";
import { Button } from "@/components/ui/button";
import type { ExamAttemptExtendedType } from "@/types/exam";
import { formatDurationTimeInSeconds } from "@/utils/formatDurationTime";

/** Simulado em andamento mais recente, para retomar em um clique. */
export default function ContinueExamSection({ attempt }: { attempt: ExamAttemptExtendedType }) {
  const percent = attempt.total_questions
    ? Math.round((attempt.answered_questions / attempt.total_questions) * 100)
    : 0;

  return (
    <section
      aria-label="Continuar simulado"
      className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center"
    >
      <InstitutionLogo institution={attempt.institution} className="hidden sm:flex" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">Continue de onde parou</p>
        <h2 className="mt-0.5 truncate text-base font-semibold">{attempt.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm tabular-nums text-muted-foreground">
          <div
            role="progressbar"
            aria-label="Questões respondidas"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
          <span>
            {attempt.answered_questions} de {attempt.total_questions} questões
          </span>
          <span>{formatDurationTimeInSeconds(attempt.duration_time)} de prova</span>
        </div>
      </div>
      <Button
        nativeButton={false}
        className="h-10 shrink-0 px-4"
        render={<Link to={`/simulados/${attempt.exam_id}/${attempt.id}`} />}
      >
        <Play className="size-4" />
        Continuar simulado
      </Button>
    </section>
  );
}
