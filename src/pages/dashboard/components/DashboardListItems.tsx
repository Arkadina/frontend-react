import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Layers, ListChecks, RotateCcw, Target, Trash2 } from "lucide-react";

import type { UserListWithQuestionsAnswered } from "@/types";
import { useListsStore } from "@/providers/ListStoreProvider";
import { cn } from "@/lib/utils";
import PopoverDeleteList from "@/components/shared/PopoverDeleteList";
import { createClient } from "@/utils/supabase/client";
import { disciplineConfig } from "@/constants/disciplines";

type ListStatus = { label: string; className: string };

function listStatus(answered: number, total: number): ListStatus {
  if (total === 0) return { label: "Vazia", className: "bg-muted text-muted-foreground" };
  if (answered === 0) return { label: "Nova", className: "bg-primary-soft text-primary-soft-foreground" };
  if (answered >= total) return { label: "Concluída", className: "bg-success/10 text-success" };
  return { label: "Em andamento", className: "bg-warning/10 text-warning-strong" };
}

function DashboardListItems({ lists, limit }: { lists: UserListWithQuestionsAnswered[]; limit?: number }) {
  const navigate = useNavigate();
  const supabase = createClient();
  const removeUserListById = useListsStore((state) => state.removeUserListById);

  const sortedLists = useMemo(() => [...lists].reverse().slice(0, limit ?? lists.length), [lists, limit]);

  async function handleDeleteList(listId: string) {
    const { error } = await supabase.from("lists").delete().eq("id", listId);

    if (!error) {
      removeUserListById(listId);
    }
  }

  function handleNavigate(id: string) {
    navigate(`/listas/${id}`);
  }

  return (
    <div className="flex flex-col gap-0.5">
      {sortedLists.map((list) => {
        const discipline = disciplineConfig[list.tag] ?? {
          color: "bg-muted text-muted-foreground",
          icon: Layers,
        };

        const IconTag = discipline.icon;
        const totalQuestions = list.lists_answers.length;
        const answered = list.lists_answers.filter((question) => question.is_answered);
        const answeredQuestions = answered.length;
        const correct = answered.filter((question) => question.is_correct).length;
        const progress = totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;
        const accuracy = answeredQuestions > 0 ? Math.round((correct / answeredQuestions) * 100) : null;
        const status = listStatus(answeredQuestions, totalQuestions);
        const done = totalQuestions > 0 && answeredQuestions >= totalQuestions;

        return (
          <div
            key={list.id}
            role="button"
            tabIndex={0}
            onClick={() => handleNavigate(list.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleNavigate(list.id);
              }
            }}
            className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60 sm:gap-4 sm:px-3"
          >
            {/* Ícone da matéria */}
            <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", discipline.color)}>
              <IconTag className="size-5" strokeWidth={1.8} />
            </div>

            {/* Nome e detalhes */}
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <p className="truncate text-sm font-semibold text-foreground">{list.name}</p>
                <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-xs font-semibold", status.className)}>
                  {status.label}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <ListChecks className="size-3.5" />
                  {answeredQuestions}/{totalQuestions}
                </span>
                {accuracy !== null && (
                  <span className="flex items-center gap-1">
                    <Target className="size-3.5" />
                    {accuracy}% de acerto
                  </span>
                )}
                <span className="hidden items-center gap-1 sm:flex">
                  <CalendarDays className="size-3.5" />
                  {new Date(list.created_at).toLocaleDateString("pt-BR")}
                </span>
              </div>
            </div>

            {/* Progresso */}
            <div className="hidden w-36 shrink-0 sm:block">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{list.tag}</span>
                <span className="font-semibold tabular-nums">{Math.round(progress)}%</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full transition-all duration-500", done ? "bg-success" : "bg-primary")}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Ações */}
            <div className="flex shrink-0 items-center gap-1" onClick={(event) => event.stopPropagation()}>
              <PopoverDeleteList
                title="Deletar lista"
                description="Esta ação é irreversível."
                onConfirm={() => handleDeleteList(list.id)}
              >
                <button
                  type="button"
                  aria-label={`Deletar lista ${list.name}`}
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground opacity-60 transition hover:bg-destructive/10 hover:text-destructive hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 className="size-4" />
                </button>
              </PopoverDeleteList>
              <span className="hidden size-8 items-center justify-center text-muted-foreground transition-colors group-hover:text-primary sm:flex">
                {done ? <RotateCcw className="size-3.5" /> : <ArrowRight className="size-4" />}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default DashboardListItems;
