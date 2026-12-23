import { Link } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";

import { disciplineConfig } from "@/constants/disciplines";
import { getListProgress } from "@/pages/listas/components/listProgress";
import type { UserListWithQuestionsAnswered } from "@/types";
import { cn } from "@/lib/utils";
import { plural } from "@/utils/format";

/** Lista em andamento mais recente, para retomar em um clique. */
export default function ResumeListCard({ list }: { list: UserListWithQuestionsAnswered }) {
  const { total, answered, percent } = getListProgress(list);
  const discipline = disciplineConfig[list.tag];
  const Icon = discipline?.icon ?? Layers;

  return (
    <Link
      to={`/listas/${list.id}`}
      className="group flex min-w-0 items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:px-5"
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          discipline?.color ?? "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted-foreground">Continue de onde parou</span>
        <span className="block truncate font-semibold">{list.name}</span>
      </span>
      <span className="hidden w-52 shrink-0 text-sm tabular-nums text-muted-foreground sm:block">
        <span className="flex justify-between gap-3">
          <span>
            {answered} de {plural(total, "questão", "questões")}
          </span>
          <span className="font-medium text-foreground">{percent}%</span>
        </span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}
