import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight, CheckCircle2, History, Layers, ListChecks, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { createClient } from "@/utils/supabase/client";
import { useUserStore } from "@/providers/UserStoreProvider";
import { disciplineConfig } from "@/constants/disciplines";

/** Marca gravada em lists.icon nas listas criadas pela seção "O que melhorar". */
export const REVIEW_ICON = { old: "review-old", new: "review-new" } as const;

/** Listas criadas antes da marca existir: reconhece pelo nome que a página dá. */
const OLD_PREFIXES = ["Revisão dos meus erros ·", "Revisão ·"];
const NEW_PREFIXES = ["Treino ·", "Novas questões ·"];
const VISIBLE = 6;

type Row = {
  id: string;
  name: string;
  tag: string | null;
  icon: string | null;
  created_at: string;
  lists_answers: { is_answered: boolean | null; is_correct: boolean | null }[];
};

type ReviewList = {
  id: string;
  name: string;
  tag: string | null;
  kind: "old" | "new";
  createdAt: string;
  total: number;
  answered: number;
  correct: number;
};

function kindOf(row: Row): ReviewList["kind"] | null {
  if (row.icon === REVIEW_ICON.old || OLD_PREFIXES.some((p) => row.name.startsWith(p))) return "old";
  if (row.icon === REVIEW_ICON.new || NEW_PREFIXES.some((p) => row.name.startsWith(p))) return "new";
  return null;
}

function useReviewLists() {
  const userId = useUserStore((state) => state.user?.id);
  return useQuery({
    // Começa com "statistics-improvement" para ser recarregada junto quando uma lista é criada.
    queryKey: ["statistics-improvement", userId, "review-lists"],
    enabled: !!userId,
    staleTime: 30_000,
    queryFn: async () => {
      const supabase = createClient();
      const names = [...OLD_PREFIXES, ...NEW_PREFIXES].map((p) => `name.like."${p}*"`).join(",");
      const { data, error } = await supabase
        .from("lists")
        .select("id, name, tag, icon, created_at, lists_answers(is_answered, is_correct)")
        .eq("user_id", userId!)
        .or(`icon.in.(${REVIEW_ICON.old},${REVIEW_ICON.new}),${names}`)
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;

      return ((data ?? []) as unknown as Row[]).flatMap((row): ReviewList[] => {
        const kind = kindOf(row);
        if (!kind) return [];
        const answers = row.lists_answers ?? [];
        return [
          {
            id: row.id,
            name: row.name,
            tag: row.tag,
            kind,
            createdAt: row.created_at,
            total: answers.length,
            answered: answers.filter((a) => a.is_answered).length,
            correct: answers.filter((a) => a.is_answered && a.is_correct).length,
          },
        ];
      });
    },
  });
}

export default function ReviewLists() {
  const { data, isLoading } = useReviewLists();

  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[150px] animate-pulse rounded-xl bg-muted/60" />
        ))}
      </div>
    );
  }

  const lists = data ?? [];
  // Em andamento primeiro, depois as não iniciadas, por último as concluídas.
  const rank = (l: ReviewList) => (l.answered === l.total ? 2 : l.answered > 0 ? 0 : 1);
  const sorted = lists.slice().sort((a, b) => rank(a) - rank(b));
  const done = lists.filter((l) => l.total > 0 && l.answered === l.total).length;

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
            <ListChecks className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Suas listas de revisão</p>
            <p className="text-xs text-muted-foreground">
              {lists.length
                ? `${lists.length} ${lists.length === 1 ? "lista criada" : "listas criadas"} · ${done} ${done === 1 ? "concluída" : "concluídas"}`
                : "As listas que você criar acima aparecem aqui"}
            </p>
          </div>
        </div>
        {lists.length > VISIBLE && (
          <Link to="/listas" className="text-xs font-semibold text-primary hover:underline">
            Ver todas
          </Link>
        )}
      </div>

      {!lists.length ? (
        <div className="mt-5 rounded-xl border border-dashed border-border/80 px-6 py-8 text-center text-xs text-muted-foreground">
          Nenhuma lista de revisão ainda. Use &quot;Refazer as que errei&quot; ou &quot;Questões novas&quot; para criar
          a primeira.
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.slice(0, VISIBLE).map((list) => (
            <ReviewListCard key={list.id} list={list} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewListCard({ list }: { list: ReviewList }) {
  const isOld = list.kind === "old";
  const finished = list.total > 0 && list.answered === list.total;
  const started = list.answered > 0;
  const progress = list.total ? (list.answered / list.total) * 100 : 0;
  const accuracy = list.answered ? Math.round((list.correct / list.answered) * 100) : null;
  const { color, icon: SubjectIcon } = disciplineConfig[list.tag ?? ""] ?? {
    color: "bg-muted text-muted-foreground",
    icon: Layers,
  };
  const KindIcon = isOld ? History : Sparkles;

  return (
    <li>
      <Link
        to={`/listas/${list.id}`}
        className="group flex h-full flex-col rounded-xl border border-border/70 p-4 transition-colors hover:border-primary/40 hover:bg-muted/30"
      >
        <div className="flex items-start gap-3">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", color)}>
            <SubjectIcon className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{list.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-1.5 py-px font-medium",
                  isOld ? "bg-destructive/10 text-destructive" : "bg-primary-soft text-primary-soft-foreground",
                )}
              >
                <KindIcon className="size-3" />
                {isOld ? "Erradas" : "Novas"}
              </span>
              {formatDistanceToNow(new Date(list.createdAt), { addSuffix: true, locale: ptBR })}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-muted-foreground tabular-nums">
            {list.answered}/{list.total} respondidas
          </span>
          {accuracy !== null && (
            <span
              className={cn(
                "font-semibold tabular-nums",
                accuracy >= 70 ? "text-success" : accuracy >= 40 ? "text-warning-strong" : "text-destructive",
              )}
            >
              {accuracy}% de acerto
            </span>
          )}
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-all", finished ? "bg-success" : "bg-primary")}
            style={{ width: `${progress}%` }}
          />
        </div>

        <span
          className={cn(
            "mt-4 inline-flex items-center gap-1.5 text-xs font-semibold",
            finished ? "text-success" : "text-primary",
          )}
        >
          {finished ? (
            <>
              <CheckCircle2 className="size-3.5" /> Concluída · ver resultado
            </>
          ) : (
            <>
              {started ? "Continuar" : "Começar"}
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </span>
      </Link>
    </li>
  );
}
