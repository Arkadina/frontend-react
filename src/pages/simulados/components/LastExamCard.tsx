import { type ExamAttemptExtendedType, ExamAttemptStatusLabel, ExamAttemptTypeStatus } from "@/types/exam";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatDurationTimeInSeconds } from "@/utils/formatDurationTime";
import { cn } from "@/lib/utils";
import { InstitutionList } from "@/constants/institutions";
import { CircularProgress } from "@/pages/simulados/components/CircularProgress";

export default function LastExamCard({ examAttempt }: { examAttempt: ExamAttemptExtendedType }) {
  const navigate = useNavigate();

  function handleOnClick() {
    if (isFinished) return navigate(`/simulados/${examAttempt.exam_id}/${examAttempt.id}/resultado`);

    navigate(`/simulados/${examAttempt.exam_id}/${examAttempt.id}`);
  }

  const isInProgress = examAttempt.status == ExamAttemptTypeStatus.IN_PROGRESS;
  const isNotStarted = examAttempt.status == ExamAttemptTypeStatus.NOT_STARTED;
  const isPaused = examAttempt.status == ExamAttemptTypeStatus.PAUSED;
  const isFinished = examAttempt.status == ExamAttemptTypeStatus.FINISHED;

  const institution = InstitutionList[examAttempt.institution]?.name ?? examAttempt.institution;
  const duration = formatDurationTimeInSeconds(examAttempt.duration_time).replace(
    /(\d+)s$/,
    (_, seconds: string) => `${seconds.padStart(2, "0")}s`,
  );
  const answerCount = isFinished ? examAttempt.correct_answers : examAttempt.answered_questions;
  const answerLabel = isFinished ? "acertos" : "respondidas";

  return (
    <button
      type="button"
      onClick={handleOnClick}
      aria-label={`${isFinished ? "Ver resultado" : "Abrir simulado"}: ${examAttempt.title}`}
      className="flex w-full min-w-0 flex-col rounded-xl border border-border bg-card px-4 py-4 text-left transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="flex w-full items-center justify-between gap-3">
        <p className="text-xs font-medium text-foreground/75">
          {institution} · {examAttempt.year}
        </p>
        <span
          className={cn(
            "shrink-0 rounded-md px-2 py-1 text-xs font-medium",
            isFinished && "bg-success/10 text-success",
            isInProgress && "bg-primary-soft text-primary-soft-foreground",
            isPaused && "bg-warning/10 text-warning-strong",
            isNotStarted && "bg-muted text-muted-foreground",
          )}
        >
          {isFinished ? "Concluído" : ExamAttemptStatusLabel[examAttempt.status]}
        </span>
      </div>

      <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-foreground">{examAttempt.title}</h3>

      <div className="mt-4 flex w-full items-center gap-3">
        <CircularProgress value={examAttempt.accuracy} size={56} strokeWidth={4} />
        <div className="min-w-0 space-y-2 text-[13px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock3 className="size-3.5 shrink-0" />
            <span>{duration}</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="size-3.5 shrink-0" />
            <span>
              {answerCount}/{examAttempt.total_questions} {answerLabel}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex w-full items-center justify-between border-t border-border pt-3 text-sm font-medium text-primary-soft-foreground">
        <span>{isFinished ? "Ver resultado" : isNotStarted ? "Iniciar simulado" : "Continuar simulado"}</span>
        <ArrowRight className="size-4" />
      </div>
    </button>
  );
}
