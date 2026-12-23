import { Link } from "react-router-dom";
import { ArrowUpRight, Layers, Trash2 } from "lucide-react";

import type { UserListWithQuestionsAnswered } from "@/types";
import { createClient } from "@/utils/supabase/client";
import { useListsStore } from "@/providers/ListStoreProvider";
import { cn } from "@/lib/utils";
import PopoverDeleteList from "@/components/shared/PopoverDeleteList";

import { disciplineConfig, tags } from "@/constants/disciplines";
import { getListProgress, type ListStatus } from "@/pages/listas/components/listProgress";
import ProgressRing from "@/pages/listas/components/ProgressRing";

const STATUS_LABELS: Record<ListStatus, string> = {
  not_started: "Não iniciada",
  in_progress: "Em andamento",
  completed: "Concluída",
};

export default function ListCard({ list }: { list: UserListWithQuestionsAnswered }) {
  const removeUserListById = useListsStore((state) => state.removeUserListById);

  const { total, answered, correct, percent, status } = getListProgress(list);
  const discipline = disciplineConfig[list.tag];
  const Icon = discipline?.icon ?? Layers;
  const disciplineLabel = tags.find((t) => t.value === list.tag)?.label ?? list.tag;
  const isCompleted = status === "completed";

  async function handleDeleteList() {
    const supabase = createClient();
    const { error } = await supabase.from("lists").delete().eq("id", list.id);

    if (!error) {
      removeUserListById(list.id);
    }
  }

  return (
    <article className="group relative flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:border-primary/40">
      {/* Link cobrindo o card inteiro; o botão de deletar fica acima dele */}
      <Link
        to={`/listas/${list.id}`}
        aria-label={`Abrir lista ${list.name}`}
        className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              discipline?.color ?? "bg-muted text-muted-foreground",
            )}
          >
            <Icon className="size-4" />
          </div>
          <span className="truncate text-sm text-muted-foreground">{disciplineLabel}</span>
        </div>

        <div className="relative z-10">
          <PopoverDeleteList
            title="Excluir lista"
            description="Tem certeza que deseja excluir esta lista? Esta ação é irreversível."
            onConfirm={handleDeleteList}
          >
            <button
              type="button"
              aria-label={`Excluir lista ${list.name}`}
              className="flex size-8 items-center justify-center rounded-lg text-muted-foreground/60 transition-all hover:bg-destructive/10 hover:text-destructive focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
            >
              <Trash2 className="size-4" />
            </button>
          </PopoverDeleteList>
        </div>
      </div>

      <h3 className="mt-4 line-clamp-2 text-base font-semibold leading-snug text-foreground">{list.name}</h3>

      <div className="mt-5 flex items-center gap-4">
        <ProgressRing value={percent} barClassName={isCompleted ? "text-success" : "text-primary"}>
          <span className="text-xs font-semibold tabular-nums text-foreground">{percent}%</span>
        </ProgressRing>

        <div className="min-w-0 text-sm">
          <p className="font-semibold text-foreground">
            {answered}/{total} respondidas
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {correct} {correct === 1 ? "acerto" : "acertos"} · {STATUS_LABELS[status]}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
        <span>Criada em {new Date(list.created_at).toLocaleDateString("pt-BR")}</span>
        <span className="flex items-center gap-1 font-medium text-primary-soft-foreground transition-transform group-hover:translate-x-0.5">
          Abrir
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </article>
  );
}
