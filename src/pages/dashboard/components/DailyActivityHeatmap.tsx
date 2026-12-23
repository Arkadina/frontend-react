import { useEffect, useState, useMemo } from "react";
import { eachDayOfInterval, endOfWeek, format, startOfWeek, subMonths, addDays, isFuture } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2 } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { formatNumber } from "@/utils/format";
import { useUserStore } from "@/providers/UserStoreProvider";

const MONTHS_TO_SHOW = 4;

/** Agrupa os dias em semanas de 7 dias (domingo a sábado). */
function groupByWeek(days: Date[]) {
  const weeks: Date[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7));
  }
  return weeks;
}

function getHeatmapColor(count: number) {
  if (count === 0) return "bg-muted";
  if (count <= 5) return "bg-primary/40";
  if (count <= 10) return "bg-primary/60";
  if (count <= 15) return "bg-primary/75";
  return "bg-primary";
}

export default function DailyActivityHeatmap() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const userId = useUserStore((state) => state.user?.id);

  const today = new Date();
  const calendarStart = startOfWeek(subMonths(today, MONTHS_TO_SHOW), { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(today, { weekStartsOn: 0 });
  const weeks = groupByWeek(eachDayOfInterval({ start: calendarStart, end: calendarEnd }));

  useEffect(() => {
    if (!userId) return;

    async function fetchStats(currentUserId: string) {
      setLoading(true);

      try {
        const { data, error } = await createClient()
          .from("user_daily_heatmap")
          .select("day, total_questions")
          .eq("user_id", currentUserId)
          .gte("day", format(calendarStart, "yyyy-MM-dd"))
          .lte("day", format(calendarEnd, "yyyy-MM-dd"));

        if (error) {
          console.error("Error fetching heatmap:", error);
          return;
        }

        const statsByDay: Record<string, number> = {};
        data?.forEach((item) => {
          if (item.day) statsByDay[item.day] = Number(item.total_questions);
        });

        setStats(statsByDay);
      } catch (err) {
        console.error("Unexpected error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchStats(userId);
  }, [userId]);

  const totalQuestions = useMemo(() => {
    return Object.values(stats).reduce((acc, curr) => acc + curr, 0);
  }, [stats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[100px] w-full">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">Últimos {MONTHS_TO_SHOW + 1} meses</p>
        </div>

        <span className="text-sm text-muted-foreground">
          <strong className="text-foreground">{formatNumber(totalQuestions)}</strong> questões
        </span>
      </div>

      <div className="w-full">
        <div className="flex gap-[3px]">
          {/* Day Labels (Mon, Wed, Fri) */}
          <div className="mr-1 flex flex-col gap-[3px] pt-[17px]">
            <DayLabels />
            <DayLabels day="Seg" />
            <DayLabels />
            <DayLabels day="Qua" />
            <DayLabels />
            <DayLabels day="Sex" />
            <DayLabels />
          </div>

          <TooltipProvider delay={50}>
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex min-w-0 max-w-5 flex-1 flex-col gap-[3px]">
                {/* Month label for the first week of a month */}
                <div className="h-[14px] mb-0.5">
                  {weekIndex === 0 || format(week[0], "MMM") !== format(addDays(week[0], -7), "MMM") ? (
                    <span className="text-[10px] text-muted-foreground block whitespace-nowrap">
                      {format(week[0], "MMM", { locale: ptBR }).replace(".", "")}
                    </span>
                  ) : null}
                </div>

                {week.map((day) => {
                  const dateKey = format(day, "yyyy-MM-dd");
                  const count = stats[dateKey] || 0;
                  const isFutureDate = isFuture(day);

                  return (
                    <Tooltip key={dateKey}>
                      <TooltipTrigger
                        render={
                          <div
                            className={cn(
                              "aspect-square w-full rounded-[2px]",
                              isFutureDate ? "bg-transparent opacity-0" : getHeatmapColor(count),
                            )}
                          />
                        }
                      />
                      <TooltipContent side="top" className="text-xs">
                        <p className="font-semibold">
                          {count} {count === 1 ? "questão" : "questões"}
                        </p>
                        <p className="text-muted-foreground">{format(day, "d 'de' MMMM, yyyy", { locale: ptBR })}</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </TooltipProvider>
        </div>
      </div>

      {/* Legend */}
      <LegendHeatmap />
    </div>
  );
}

function DayLabels({ day }: { day?: string }) {
  return <span className="text-[9px] text-muted-foreground flex min-h-0 flex-1 items-center leading-none">{day}</span>;
}

function LegendHeatmap() {
  return (
    <div className="flex items-center justify-end gap-2 text-[10px] text-muted-foreground mt-1">
      <span>Menos</span>
      <div className="flex gap-[3px]">
        <div className="h-[10px] w-[10px] rounded-[2px] bg-muted" />
        <div className="h-[10px] w-[10px] rounded-[2px] bg-primary/40" />
        <div className="h-[10px] w-[10px] rounded-[2px] bg-primary/60" />
        <div className="h-[10px] w-[10px] rounded-[2px] bg-primary/75" />
        <div className="h-[10px] w-[10px] rounded-[2px] bg-primary" />
      </div>
      <span>Mais</span>
    </div>
  );
}
