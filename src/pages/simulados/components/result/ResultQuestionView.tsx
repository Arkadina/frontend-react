import React, { useEffect, useMemo, useRef } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, Clock, Hourglass, XCircle } from "lucide-react";

import { QuestionContainer } from "@/pages/questoes/components/QuestionContainer";
import { cn } from "@/lib/utils";
import type { ExamQuestionAnswer } from "@/pages/simulados/ExamResultPage";
import { type QuestionOutcome, formatSeconds, getOutcome } from "@/pages/simulados/components/result/stats";

type Props = {
  question: ExamQuestionAnswer | null;
  /** 1-based position inside the current filter. */
  position: number;
  count: number;
  onPrev: () => void;
  onNext: () => void;
};

const STATUS: Record<
  QuestionOutcome,
  { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  correct: { label: "Você acertou", icon: CheckCircle2, className: "bg-success/10 text-success" },
  wrong: { label: "Você errou", icon: XCircle, className: "bg-destructive/10 text-destructive" },
  blank: { label: "Em branco", icon: CircleDashed, className: "bg-muted text-muted-foreground" },
  pending: { label: "Aguardando correção", icon: Hourglass, className: "bg-warning/10 text-warning-strong" },
};

const letter = (i: number | null | undefined) => (i == null ? null : String.fromCharCode(65 + Number(i)));

/**
 * Renders only the selected question. Mounting every question at once meant one MathJax
 * context, one markdown parse and two Supabase count queries per question.
 */
export default function ResultQuestionView({ question, position, count, onPrev, onNext }: Props) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hasPrev = position > 1;
  const hasNext = position < count;

  // Keyboard navigation: ← / →, ignored while typing.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" && hasPrev) onPrev();
      if (e.key === "ArrowRight" && hasNext) onNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasPrev, hasNext, onPrev, onNext]);

  // Start each question at the top of the panel.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [question?.question_id]);

  // Shape the row into what the shared question components expect.
  const containerQuestion = useMemo(
    () => (question ? ({ ...question, id: (question as any).id ?? question.question_id } as any) : null),
    [question],
  );

  const dissertativeAnswer = useMemo(
    () =>
      question && question.type === "dissertative"
        ? {
            answer_text: question.answer_text ?? null,
            model_answer: question.model_answer,
            model_score: question.model_score,
            is_correct: question.is_correct,
            is_answered: question.is_answered,
          }
        : null,
    [question],
  );

  if (!question || !containerQuestion) {
    return (
      <div className="flex h-full min-h-60 items-center justify-center rounded-xl border border-border bg-card p-8">
        <p className="text-sm text-muted-foreground">Selecione uma questão para revisar.</p>
      </div>
    );
  }

  const outcome = getOutcome(question);
  const status = STATUS[outcome];
  const StatusIcon = status.icon;
  const number = question.exam_question_number ?? position;
  const time = Number(question.duration_time) > 0 ? Number(question.duration_time) : null;
  const isObjective = question.type !== "dissertative";

  return (
    <div className="flex min-h-0 flex-col rounded-xl border border-border bg-card xl:h-full xl:overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Questão <span className="tabular-nums">{number}</span>
            </p>
            <p className="text-xs tabular-nums text-muted-foreground">
              {position} de {count}
            </p>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold",
              status.className,
            )}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {status.label}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {isObjective && (
            <>
              <AnswerChip
                label="Sua resposta"
                value={letter(question.answer) ?? "—"}
                tone={outcome === "correct" ? "good" : outcome === "wrong" ? "bad" : "muted"}
              />
              <AnswerChip label="Gabarito" value={letter(question.correct_answer) ?? "—"} tone="good" />
            </>
          )}
          {!isObjective && question.model_score != null && (
            <AnswerChip label="Nota" value={String(question.model_score)} tone={question.is_correct ? "good" : "bad"} />
          )}
          {time != null && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 tabular-nums">
              <Clock className="h-3 w-3" />
              {formatSeconds(time)}
            </span>
          )}
        </div>

        <div className="hidden items-center gap-1 xl:flex">
          <NavButton direction="prev" disabled={!hasPrev} onClick={onPrev} />
          <NavButton direction="next" disabled={!hasNext} onClick={onNext} />
        </div>
      </div>

      {/* Question */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 xl:overflow-y-auto xl:overscroll-contain [&>div]:mb-0 [&>div]:max-w-none [&>div]:rounded-none [&>div]:border-0 [&>div]:bg-transparent"
      >
        <QuestionContainer
          key={containerQuestion.id}
          question={containerQuestion}
          answeredAlternative={question.answer}
          questionAnswer={dissertativeAnswer}
        />
      </div>

      {/* Footer nav (always on mobile, the toolbar has it on desktop) */}
      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-2 rounded-b-2xl border-t border-border bg-card/95 px-3 py-2.5 backdrop-blur xl:hidden">
        <NavButton direction="prev" disabled={!hasPrev} onClick={onPrev} withLabel />
        <span className="text-xs tabular-nums text-muted-foreground">
          {position} / {count}
        </span>
        <NavButton direction="next" disabled={!hasNext} onClick={onNext} withLabel />
      </div>
    </div>
  );
}

function AnswerChip({ label, value, tone }: { label: string; value: string; tone: "good" | "bad" | "muted" }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-2 py-1">
      <span className="hidden sm:inline">{label}</span>
      <span
        className={cn(
          "flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-semibold text-white",
          tone === "good" && "bg-success",
          tone === "bad" && "bg-destructive",
          tone === "muted" && "bg-muted-foreground/40",
        )}
        aria-label={`${label}: ${value}`}
      >
        {value}
      </span>
    </span>
  );
}

function NavButton({
  direction,
  disabled,
  onClick,
  withLabel = false,
}: {
  direction: "prev" | "next";
  disabled: boolean;
  onClick: () => void;
  withLabel?: boolean;
}) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  const label = direction === "prev" ? "Anterior" : "Próxima";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`${label} questão`}
      title={`${label} (${direction === "prev" ? "←" : "→"})`}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-border bg-background text-sm font-medium text-foreground transition-colors",
        "hover:bg-muted disabled:pointer-events-none disabled:opacity-40",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
        withLabel ? "px-3" : "w-9",
        direction === "next" && withLabel && "flex-row-reverse",
      )}
    >
      <Icon className="h-4 w-4" />
      {withLabel && label}
    </button>
  );
}
