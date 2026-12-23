import { Flame } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { localDateKey, useUserActivity } from "@/hooks/user/useUserActivity";
import { cn } from "@/lib/utils";

const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MILESTONES = [3, 7, 14, 30, 60, 100, 180, 365];

/** Chama com uma chaminha menor dentro (mais clara quando acesa). */
function DoubleFlame({ lit, className }: { lit: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)} aria-hidden>
      <Flame
        className={cn("size-full", lit ? "fill-warning text-warning-strong" : "fill-muted text-muted-foreground/50")}
      />
      <Flame
        strokeWidth={0}
        className={cn(
          "absolute bottom-[12%] left-1/2 size-[48%] -translate-x-1/2",
          lit ? "fill-warning" : "fill-muted-foreground/30",
        )}
      />
    </span>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? "dia" : "dias"}`;

/** The last 7 days, oldest first, ending today. */
function lastSevenDays() {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - i));
    return { key: localDateKey(date), letter: WEEKDAY_LETTERS[date.getDay()], isToday: i === 6 };
  });
}

export default function HeaderStreak() {
  const { streak, bestStreak, recentDays } = useUserActivity();

  const active = new Set(recentDays);
  const days = lastSevenDays();
  const activeToday = active.has(days[6].key);
  const lit = streak > 0;

  const nextGoal = MILESTONES.find((m) => m > streak) ?? Math.ceil((streak + 1) / 100) * 100;
  const progress = Math.min(100, Math.round((streak / nextGoal) * 100));

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Sequência de estudos: ${plural(streak)}`}
            className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold tabular-nums transition-colors hover:bg-muted"
          >
            <DoubleFlame lit={lit} className="size-4" />
            {streak}
          </button>
        }
      />

      <PopoverContent align="end" sideOffset={8} className="w-80 rounded-xl p-5">
        <div className="flex items-center gap-4">
          <DoubleFlame lit={lit} className="size-12" />
          <div>
            <p className={cn("text-2xl font-semibold", lit ? "text-warning-strong" : "text-foreground")}>
              {plural(streak)}
            </p>
            <p className="text-sm text-muted-foreground">seguidos estudando</p>
          </div>
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          {activeToday
            ? "Você já estudou hoje. Volte amanhã para manter a chama acesa."
            : "Estude hoje para acender a chama."}
        </p>

        <ol className="mt-4 grid grid-cols-7 gap-1 rounded-xl bg-muted/50 px-3 py-3">
          {days.map((day) => {
            const isActive = active.has(day.key);
            return (
              <li key={day.key} className="flex flex-col items-center gap-2">
                <span
                  className={cn("text-xs", day.isToday ? "font-semibold text-foreground" : "text-muted-foreground")}
                >
                  {day.letter}
                </span>
                <DoubleFlame lit={isActive} className="size-5" />
                <span className="sr-only">{isActive ? "Dia com estudo" : "Dia sem estudo"}</span>
              </li>
            );
          })}
        </ol>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Próxima meta</span>
            <span className="font-semibold tabular-nums">
              {streak}/{plural(nextGoal)}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-warning transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4 text-sm">
          <span className="text-muted-foreground">Seu recorde</span>
          <span className="font-semibold tabular-nums">{plural(Math.max(bestStreak, streak))}</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}
