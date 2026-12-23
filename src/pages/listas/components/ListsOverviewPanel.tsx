import { Layers } from "lucide-react";

import type { UserListWithQuestionsAnswered } from "@/types";
import { cn } from "@/lib/utils";
import { disciplineConfig, tags } from "@/constants/disciplines";
import { getListProgress } from "@/pages/listas/components/listProgress";
import ProgressRing from "@/pages/listas/components/ProgressRing";

const MAX_SUBJECTS = 3;

export default function ListsOverviewPanel({ lists }: { lists: UserListWithQuestionsAnswered[] }) {
  const progress = lists.map(getListProgress);
  const total = progress.reduce((sum, p) => sum + p.total, 0);
  const answered = progress.reduce((sum, p) => sum + p.answered, 0);
  const correct = progress.reduce((sum, p) => sum + p.correct, 0);
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;

  const totals = [
    { label: "Listas", value: String(lists.length) },
    { label: "Concluídas", value: String(progress.filter((p) => p.status === "completed").length) },
    { label: "Respondidas", value: `${answered}/${total}` },
  ];

  // Soma as questões de todas as listas de cada matéria e mostra as que têm mais questões.
  const subjectProgress = Object.values(
    lists.reduce<Record<string, { tag: string; total: number; answered: number }>>((acc, list, index) => {
      const entry = (acc[list.tag] ??= { tag: list.tag, total: 0, answered: 0 });
      entry.total += progress[index].total;
      entry.answered += progress[index].answered;
      return acc;
    }, {}),
  )
    .filter((subject) => subject.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, MAX_SUBJECTS);

  return (
    <section aria-label="Seu progresso" className="flex flex-col rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-base font-semibold text-foreground">Seu progresso</h2>

        <dl className="flex divide-x divide-border">
          {totals.map(({ label, value }) => (
            <div key={label} className="px-3 text-center first:pl-0 last:pr-0">
              <dd className="text-sm font-semibold tabular-nums text-foreground">{value}</dd>
              <dt className="text-xs text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4 grid flex-1 gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
        <div className="flex flex-col items-center justify-center rounded-xl bg-muted/50 p-4">
          <ProgressRing value={accuracy} size={88} strokeWidth={8} trackClassName="text-border">
            <div className="text-center">
              <p className="text-xl font-semibold tabular-nums text-foreground">
                {answered > 0 ? `${accuracy}%` : "—"}
              </p>
              <p className="text-xs text-muted-foreground">de acerto</p>
            </div>
          </ProgressRing>
          <p className="mt-2 text-xs text-muted-foreground">
            {correct} {correct === 1 ? "acerto" : "acertos"} em {answered}
          </p>
        </div>

        <div className="min-w-0 self-center">
          <p className="text-sm font-semibold text-foreground">Progresso por matéria</p>

          {subjectProgress.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Adicione questões às suas listas para ver seu progresso.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {subjectProgress.map((subject) => {
                const discipline = disciplineConfig[subject.tag];
                const Icon = discipline?.icon ?? Layers;
                const label = tags.find((t) => t.value === subject.tag)?.label ?? subject.tag;
                const percent = Math.round((subject.answered / subject.total) * 100);

                return (
                  <li key={subject.tag} className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg",
                        discipline?.color ?? "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-medium text-foreground">{label}</span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {subject.answered}/{subject.total} · {percent}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
