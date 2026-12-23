import { usePlansDialog } from "@/stores/plansDialog";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, ListChecks, Lock, Sun, Target, Zap, type LucideIcon } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useQuestionProgress } from "@/hooks/user/useQuestionProgress";

function Row({
  icon: Icon,
  tone,
  label,
  count,
  goal,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  count: number;
  goal: number | null;
}) {
  const done = goal != null && count >= goal;
  return (
    <div className="flex items-center gap-3">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tone)}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-semibold tabular-nums">
            {count}
            {goal != null && <span className="font-normal text-muted-foreground"> / {goal}</span>}
          </span>
        </div>
        {goal != null ? (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full transition-all", done ? "bg-success" : "bg-primary")}
              style={{ width: `${Math.min(100, (count / Math.max(1, goal)) * 100)}%` }}
            />
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Sem meta definida</p>
        )}
      </div>
    </div>
  );
}

/** Questões do dia no header: "7/20" no Free (limite) ou contra a meta diária nos pagos. */
export default function HeaderQuestionCounter() {
  const { progress, limitReached } = useQuestionProgress();
  if (!progress) return null;

  const limit = progress.dailyLimit;
  const today = progress.todayCount;
  const used = limit != null ? Math.min(progress.limitUsed, limit) : today;
  const target = limit ?? progress.dailyGoal;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Questões hoje: ${used}${target != null ? ` de ${target}` : ""}`}
            className={cn(
              "flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold tabular-nums transition-colors hover:bg-muted",
              limitReached ? "border-warning/40 text-warning-strong" : "border-border/70",
            )}
          >
            {limitReached ? <Lock className="size-4" /> : <ListChecks className="size-4 text-primary" />}
            {used}
            {target != null && <span className="font-normal text-muted-foreground">/{target}</span>}
          </button>
        }
      />

      <PopoverContent align="end" sideOffset={8} className="w-80 rounded-xl p-0">
        <div className="flex items-center gap-3 p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <Target className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">Suas questões</p>
            <p className="text-xs text-muted-foreground">Avulsas, listas e simulados</p>
          </div>
        </div>

        <div className="space-y-4 border-t border-border/60 p-4">
          <Row
            icon={Sun}
            tone="bg-warning/10 text-warning-strong"
            label="Hoje"
            count={today}
            goal={progress.dailyGoal}
          />
          <Row
            icon={CalendarDays}
            tone="bg-primary-soft text-primary-soft-foreground"
            label="Esta semana"
            count={progress.weekCount}
            goal={progress.weeklyGoal}
          />
        </div>

        {limit != null && (
          <div className="border-t border-border/60 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Lock className="size-3.5" />
                Limite do plano Free
              </span>
              <span className={cn("font-semibold tabular-nums", limitReached && "text-warning-strong")}>
                {used}/{limit}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full", limitReached ? "bg-warning" : "bg-primary")}
                style={{ width: `${Math.min(100, (used / Math.max(1, limit)) * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {limitReached ? "Você usou as questões de hoje. " : `Restam ${limit - used} questões hoje. `}
              Renova à meia-noite. Simulados não contam.
            </p>
          </div>
        )}

        <div className="flex gap-1 border-t border-border/60 p-2">
          <Link
            to="/"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-muted"
          >
            <Target className="size-3.5" />
            Editar metas
          </Link>
          {limit != null && (
            <button
              type="button"
              onClick={() => usePlansDialog.getState().openPlans("plans")}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Zap className="size-3.5" />
              Sem limite
              <ArrowRight className="size-3.5" />
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
