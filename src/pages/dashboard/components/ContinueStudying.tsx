import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Layers, Timer, Trophy } from "lucide-react";

import { cn } from "@/lib/utils";
import { useListsStore } from "@/providers/ListStoreProvider";
import { useUserStore } from "@/providers/UserStoreProvider";
import { ExamAttemptTypeStatus } from "@/types/exam";
import { createClient } from "@/utils/supabase/client";

import { disciplineConfig } from "@/constants/disciplines";

type Item = {
  key: string;
  kind: "simulado" | "lista";
  title: string;
  subtitle: string;
  href: string;
  answered: number;
  total: number;
  icon: typeof Layers;
  iconClass: string;
  date: string;
};

function useOpenAttempts() {
  const userId = useUserStore((state) => state.user?.id);
  return useQuery({
    queryKey: ["dashboard-open-attempts", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("exams_attempts")
        .select("id, exam_id, status, answered_questions, created_at, exams(title, institution, year, total_questions)")
        .eq("user_id", userId!)
        .neq("status", ExamAttemptTypeStatus.FINISHED)
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export default function ContinueStudying() {
  const lists = useListsStore((state) => state.lists);
  const { data: attempts, isLoading } = useOpenAttempts();

  const items = useMemo<Item[]>(() => {
    const exams: Item[] = (attempts ?? [])
      .filter((a) => a.exam_id && a.exams)
      .map((a) => ({
        key: `exam-${a.id}`,
        kind: "simulado",
        title: a.exams!.title,
        subtitle: [a.exams!.institution, a.exams!.year].filter(Boolean).join(" · ") || "Simulado",
        href: `/simulados/${a.exam_id}/${a.id}`,
        answered: a.answered_questions ?? 0,
        total: a.exams!.total_questions ?? 0,
        icon: Trophy,
        iconClass: "bg-primary-soft text-primary-soft-foreground",
        date: a.created_at,
      }));

    const openLists: Item[] = (lists ?? [])
      .map((list) => {
        const total = list.lists_answers.length;
        const answered = list.lists_answers.filter((q) => q.is_answered).length;
        const config = disciplineConfig[list.tag] ?? { color: "bg-muted text-muted-foreground", icon: Layers };
        return {
          key: `list-${list.id}`,
          kind: "lista" as const,
          title: list.name || "Lista sem nome",
          subtitle: list.tag,
          href: `/listas/${list.id}`,
          answered,
          total,
          icon: config.icon,
          iconClass: config.color,
          date: list.updated_at ?? list.created_at,
        };
      })
      .filter((l) => l.total > 0 && l.answered < l.total)
      // Começadas primeiro, depois as mais recentes.
      .sort((a, b) => Number(b.answered > 0) - Number(a.answered > 0) || b.date.localeCompare(a.date));

    return [...exams, ...openLists].slice(0, 4);
  }, [attempts, lists]);

  if (isLoading || !lists) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-xl bg-muted/60" />
        ))}
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">Continue de onde parou</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          const pct = item.total ? Math.round((item.answered / item.total) * 100) : 0;
          return (
            <Link
              key={item.key}
              to={item.href}
              className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
            >
              <div className="flex items-start gap-3">
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", item.iconClass)}>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      {item.kind === "simulado" ? "Simulado" : "Lista"}
                    </span>
                    {item.kind === "simulado" && <Timer className="size-3 text-muted-foreground" />}
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>
                </div>
                <ArrowRight className="mt-3 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>
                    {item.answered} de {item.total || "?"} questões
                  </span>
                  <span className="font-semibold text-foreground">{pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={"h-full rounded-full bg-primary"} style={{ width: `${pct}%` }} />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
